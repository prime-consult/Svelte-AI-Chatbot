<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import ChatList from '$lib/components/ChatList.svelte';
	import ChatPanel from '$lib/components/ChatPanel.svelte';
	import EmptyScreen from '$lib/components/EmptyScreen.svelte';
	import { cn } from '$lib/utils';
	import { useChat, type Message } from 'ai/svelte';

	export let id: string | undefined = undefined;
	export let initialMessages: Message[] | undefined = undefined;
	let className: string | undefined | null = undefined;
	export { className as class };

	const { messages, append, reload, stop, isLoading, input } = useChat({
		initialMessages,
		id,
		body: {
			id
		},
		async onFinish() {
			await invalidateAll();

			if (id && $page.url.pathname === '/') {
				await goto(`/chat/${id}`, { replaceState: true, noScroll: true, keepFocus: true });
			}
		}
	});
</script>

<div class={cn('pb-[200px] pt-4 md:pt-10', className)}>
	{#if $messages.length}
		<ChatList {messages} />
	{:else}
		<EmptyScreen {input} />
	{/if}
</div>

<ChatPanel {id} {isLoading} {stop} {append} {reload} {messages} {input} />
