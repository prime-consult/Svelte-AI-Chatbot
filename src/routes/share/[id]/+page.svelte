<script lang="ts">
	import ChatList from '$lib/components/ChatList.svelte';
	import { buttonVariants } from '$lib/components/ui/button';
	import { cn, formatDate } from '$lib/utils';
	import { writable } from 'svelte/store';
	import type { PageData } from './$types';

	export let data: PageData;

	const messages = writable(data.chat.messages);
</script>

<div class="mx-auto max-w-2xl px-4 py-8">
	<div class="mb-8 space-y-2 border-b pb-6">
		<p class="text-sm text-muted-foreground">Shared chat</p>
		<h1 class="text-2xl font-semibold tracking-tight">{data.chat.title}</h1>
		<p class="text-sm text-muted-foreground">
			{formatDate(data.chat.createdAt)} · {data.chat.messages.length} messages
		</p>
		<a href="/" class={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-2 inline-flex')}>
			Start your own chat
		</a>
	</div>

	<ChatList {messages} />
</div>
