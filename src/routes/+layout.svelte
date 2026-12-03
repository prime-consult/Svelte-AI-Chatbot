<script lang="ts">
	import { browser } from '$app/environment';
	import Header from '$lib/components/Header.svelte';
	import { resolvedTheme } from '$lib/theme';
	import '@fontsource/inter';
	import '@fontsource/jetbrains-mono';
	import { onDestroy } from 'svelte';
	import '../app.postcss';
	import type { LayoutServerData } from './$types';

	export let data: LayoutServerData;
	$: chats = data.chats;

	onDestroy(
		resolvedTheme.subscribe((value) => {
			if (!browser) return;
			const nextTheme = value === 'dark' ? 'dark' : 'light';
			document.documentElement.classList.remove('light', 'dark');
			document.documentElement.classList.add(nextTheme);
		})
	);
</script>

<svelte:head>
	<title>SvelteKit AI Chatbot</title>
</svelte:head>

<Header {chats} />
<main class="flex flex-col flex-1 bg-muted/50">
	<slot />
</main>
