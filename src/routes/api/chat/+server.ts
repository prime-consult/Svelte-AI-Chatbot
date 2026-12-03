import { clearChats, getChat, removeChat, shareChat } from '$lib/chat';
import { kv } from '$lib/kv';
import { rateLimit } from '$lib/rate-limit';
import type { ChatMessage } from '$lib/types';
import { nanoid } from '$lib/utils';
import { env } from '$env/dynamic/private';
import type { Config } from '@sveltejs/adapter-vercel';
import { error, json } from '@sveltejs/kit';
import { OpenAIStream, StreamingTextResponse } from 'ai';
import { Configuration, OpenAIApi } from 'openai-edge';
import type { RequestHandler } from './$types';

export const config: Config = {
	runtime: 'edge'
};

const MAX_MESSAGES = 40;
const MAX_MESSAGE_CHARS = 8_000;

function getClientIp(request: Request) {
	return (
		request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
		request.headers.get('x-real-ip') ||
		'anonymous'
	);
}

function validateMessages(messages: unknown): ChatMessage[] {
	if (!Array.isArray(messages) || messages.length === 0) {
		throw error(400, 'Messages are required');
	}

	if (messages.length > MAX_MESSAGES) {
		throw error(400, `Too many messages (max ${MAX_MESSAGES})`);
	}

	return messages.map((message, index) => {
		if (!message || typeof message !== 'object') {
			throw error(400, `Invalid message at index ${index}`);
		}

		const role = (message as ChatMessage).role;
		const content = (message as ChatMessage).content;

		if (role !== 'user' && role !== 'assistant' && role !== 'system') {
			throw error(400, `Invalid role at index ${index}`);
		}

		if (typeof content !== 'string' || !content.trim()) {
			throw error(400, `Invalid content at index ${index}`);
		}

		if (content.length > MAX_MESSAGE_CHARS) {
			throw error(400, `Message too long at index ${index}`);
		}

		return { role, content };
	});
}

function chatTitle(messages: ChatMessage[]) {
	const firstUser = messages.find((message) => message.role === 'user');
	const source = firstUser?.content ?? messages[0]?.content ?? 'New chat';
	return source.replace(/\s+/g, ' ').trim().slice(0, 100);
}

export const POST = (async ({ request, locals: { getSession } }) => {
	if (!env.OPENAI_API_KEY) {
		throw error(500, 'OPENAI_API_KEY is not configured');
	}

	const session = await getSession();
	const body = await request.json();
	const messages = validateMessages(body.messages);
	const id = typeof body.id === 'string' && body.id ? body.id : nanoid();

	const limiterKey = session?.user?.id ? `user:${session.user.id}` : `ip:${getClientIp(request)}`;

	try {
		const limit = await rateLimit(limiterKey, session?.user?.id ? 40 : 10, 60);
		if (!limit.success) {
			throw error(429, `Rate limit exceeded. Try again in ${limit.reset}s.`);
		}
	} catch (err) {
		// Fail open when KV is unavailable in local/dev setups.
		if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 429) {
			throw err;
		}
		console.warn('Rate limit skipped', err);
	}

	const openai = new OpenAIApi(
		new Configuration({
			apiKey: env.OPENAI_API_KEY
		})
	);

	const response = await openai.createChatCompletion({
		model: 'gpt-3.5-turbo',
		messages,
		temperature: 0.7,
		stream: true
	});

	if (!response.ok) {
		const details = await response.text();
		console.error('OpenAI error', details);
		throw error(502, 'Failed to reach OpenAI');
	}

	const stream = OpenAIStream(response, {
		async onCompletion(completion) {
			const userId = session?.user?.id;
			if (!userId) return;

			const existing = await getChat(id, userId);
			const createdAt = existing?.createdAt ?? Date.now();
			const title = existing?.title && existing.title !== 'New chat' ? existing.title : chatTitle(messages);
			const path = `/chat/${id}`;
			const payload = {
				id,
				title,
				userId,
				createdAt,
				path,
				sharePath: existing?.sharePath,
				messages: [
					...messages,
					{
						content: completion,
						role: 'assistant'
					}
				]
			};

			await kv.hmset(`chat:${id}`, payload);
			await kv.zadd(`user:chat:${userId}`, {
				score: createdAt,
				member: `chat:${id}`
			});
		}
	});

	return new StreamingTextResponse(stream);
}) satisfies RequestHandler;

export const DELETE = (async ({ request, locals: { getSession }, url }) => {
	const session = await getSession();
	if (!session?.user?.id) {
		throw error(401, 'Unauthorized');
	}

	const clearAll = url.searchParams.get('all') === 'true';
	if (clearAll) {
		await clearChats(session.user.id);
		return json({ ok: true });
	}

	const body = await request.json().catch(() => ({}));
	const id = typeof body.id === 'string' ? body.id : url.searchParams.get('id');

	if (!id) {
		throw error(400, 'Chat id is required');
	}

	const result = await removeChat({ id, userId: session.user.id });
	if ('error' in result) {
		throw error(401, result.error);
	}

	return json({ ok: true });
}) satisfies RequestHandler;

export const PATCH = (async ({ request, locals: { getSession } }) => {
	const session = await getSession();
	if (!session?.user?.id) {
		throw error(401, 'Unauthorized');
	}

	const body = await request.json();
	const id = typeof body.id === 'string' ? body.id : null;

	if (!id) {
		throw error(400, 'Chat id is required');
	}

	if (body.action === 'share') {
		const result = await shareChat(id, session.user.id);
		if ('error' in result) {
			throw error(401, result.error);
		}
		return json(result);
	}

	throw error(400, 'Unknown action');
}) satisfies RequestHandler;
