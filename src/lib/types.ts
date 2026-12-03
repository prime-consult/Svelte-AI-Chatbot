import type { Message } from 'ai';

export interface Chat {
	id: string;
	title: string;
	createdAt: number;
	userId: string;
	path: string;
	messages: Message[];
	sharePath?: string;
}

export type ChatMessage = {
	role: 'system' | 'user' | 'assistant';
	content: string;
	id?: string;
};
