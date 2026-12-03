<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import {
		AlertDialog,
		AlertDialogAction,
		AlertDialogCancel,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogFooter,
		AlertDialogHeader,
		AlertDialogTitle,
		AlertDialogTrigger
	} from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { IconSpinner } from '$lib/components/ui/icons';

	let isOpen = false;
	let isPending = false;
	let errorMessage = '';

	async function clearHistory() {
		isPending = true;
		errorMessage = '';

		try {
			const response = await fetch('/api/chat?all=true', { method: 'DELETE' });
			if (!response.ok) {
				throw new Error('Failed to clear history');
			}

			isOpen = false;
			await invalidateAll();
			await goto('/');
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Something went wrong';
		} finally {
			isPending = false;
		}
	}
</script>

<AlertDialog bind:open={isOpen}>
	<AlertDialogTrigger>
		<Button variant="ghost" disabled={isPending}>
			{#if isPending}
				<IconSpinner class="mr-2" />
			{/if}
			Clear history
		</Button>
	</AlertDialogTrigger>
	<AlertDialogContent>
		<AlertDialogHeader>
			<AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
			<AlertDialogDescription>
				This will permanently delete your chat history and remove your data from our servers.
			</AlertDialogDescription>
		</AlertDialogHeader>
		{#if errorMessage}
			<p class="text-sm text-destructive">{errorMessage}</p>
		{/if}
		<AlertDialogFooter>
			<AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
			<AlertDialogAction
				disabled={isPending}
				on:click={(event) => {
					event.preventDefault();
					clearHistory();
				}}
			>
				{#if isPending}
					<IconSpinner class="mr-2 animate-spin" />
				{/if}
				Delete
			</AlertDialogAction>
		</AlertDialogFooter>
	</AlertDialogContent>
</AlertDialog>
