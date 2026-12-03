import { getSharedChat } from '$lib/chat';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const chat = await getSharedChat(params.id);

	if (!chat) {
		throw error(404, 'Shared chat not found');
	}

	return { chat };
};
