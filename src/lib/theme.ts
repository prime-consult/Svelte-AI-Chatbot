import { browser } from '$app/environment';
import { derived, writable } from 'svelte/store';

export type Theme = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'sveltekit-ai-chatbot-theme';

function readStoredTheme(): Theme {
	if (!browser) return 'system';
	const stored = localStorage.getItem(STORAGE_KEY);
	if (stored === 'light' || stored === 'dark' || stored === 'system') {
		return stored;
	}
	return 'system';
}

function getSystemTheme(): 'light' | 'dark' {
	if (!browser) return 'light';
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const theme = writable<Theme>(readStoredTheme());

if (browser) {
	theme.subscribe((value) => {
		localStorage.setItem(STORAGE_KEY, value);
	});
}

export const resolvedTheme = derived(theme, ($theme, set) => {
	if ($theme !== 'system') {
		set($theme);
		return;
	}

	set(getSystemTheme());

	if (!browser) return;

	const media = window.matchMedia('(prefers-color-scheme: dark)');
	const onChange = () => set(getSystemTheme());

	media.addEventListener('change', onChange);
	return () => media.removeEventListener('change', onChange);
});
