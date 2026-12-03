import { kv } from '$lib/kv';
import type { Chat } from '$lib/types';

function normalizeChat(raw: Record<string, unknown> | null): Chat | null {
	if (!raw || typeof raw.id !== 'string') return null;

	const messages =
		typeof raw.messages === 'string'
			? JSON.parse(raw.messages)
			: Array.isArray(raw.messages)
				? raw.messages
				: [];

	return {
		id: raw.id,
		title: String(raw.title ?? 'New chat'),
		createdAt: Number(raw.createdAt) || Date.now(),
		userId: String(raw.userId ?? ''),
		path: String(raw.path ?? `/chat/${raw.id}`),
		messages,
		sharePath: raw.sharePath ? String(raw.sharePath) : undefined
	};
}

export async function getChats(userId?: string | null): Promise<Chat[]> {
	if (!userId) {
		return [];
	}

	try {
		const chatKeys: string[] = await kv.zrange(`user:chat:${userId}`, 0, -1, {
			rev: true
		});

		if (!chatKeys.length) {
			return [];
		}

		const pipeline = kv.pipeline();
		for (const key of chatKeys) {
			pipeline.hgetall(key);
		}

		const results = await pipeline.exec();
		return (results as (Record<string, unknown> | null)[])
			.map(normalizeChat)
			.filter((chat): chat is Chat => chat !== null);
	} catch (error) {
		console.error('Failed to load chats', error);
		return [];
	}
}

export async function getChat(id: string, userId?: string | null) {
	const raw = await kv.hgetall<Record<string, unknown>>(`chat:${id}`);
	const chat = normalizeChat(raw);

	if (!chat) {
		return null;
	}

	if (userId && chat.userId !== userId) {
		return null;
	}

	return chat;
}

export async function getSharedChat(id: string) {
	const raw = await kv.hgetall<Record<string, unknown>>(`chat:${id}`);
	const chat = normalizeChat(raw);

	if (!chat?.sharePath) {
		return null;
	}

	return chat;
}

export async function removeChat({ id, userId }: { id: string; userId: string }) {
	const uid = await kv.hget(`chat:${id}`, 'userId');

	if (!uid || String(uid) !== userId) {
		return { error: 'Unauthorized' as const };
	}

	await kv.del(`chat:${id}`);
	await kv.zrem(`user:chat:${userId}`, `chat:${id}`);

	return { ok: true as const };
}

export async function clearChats(userId: string) {
	const chats: string[] = await kv.zrange(`user:chat:${userId}`, 0, -1);

	if (!chats.length) {
		return { ok: true as const };
	}

	const pipeline = kv.pipeline();

	for (const chat of chats) {
		pipeline.del(chat);
		pipeline.zrem(`user:chat:${userId}`, chat);
	}

	await pipeline.exec();

	return { ok: true as const };
}

export async function shareChat(id: string, userId: string) {
	const chat = await getChat(id, userId);

	if (!chat) {
		return { error: 'Unauthorized' as const };
	}

	const payload = {
		...chat,
		sharePath: `/share/${chat.id}`
	};

	await kv.hmset(`chat:${chat.id}`, payload);

	return payload;
}
