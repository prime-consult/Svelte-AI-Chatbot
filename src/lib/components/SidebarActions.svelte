<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import {
		AlertDialog,
		AlertDialogAction,
		AlertDialogCancel,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogFooter,
		AlertDialogHeader,
		AlertDialogTitle
	} from '$lib/components/ui/alert-dialog';
	import { badgeVariants } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Dialog,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle
	} from '$lib/components/ui/dialog';
	import { IconShare, IconSpinner, IconTrash, IconUsers } from '$lib/components/ui/icons';
	import { Tooltip, TooltipContent, TooltipTrigger } from '$lib/components/ui/tooltip';
	import type { Chat } from '$lib/types';
	import { cn, formatDate } from '$lib/utils';

	export let chat: Chat;

	let isShareDialogOpen = false;
	let isSharePending = false;
	let sharePath = chat.sharePath;

	let isDeleteDialogOpen = false;
	let isRemovePending = false;
	let actionError = '';

	$: shareUrl = sharePath ? new URL(sharePath, $page.url.origin).toString() : '';

	async function copyShareLink() {
		isSharePending = true;
		actionError = '';

		try {
			if (!sharePath) {
				const response = await fetch('/api/chat', {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ id: chat.id, action: 'share' })
				});

				if (!response.ok) {
					throw new Error('Failed to create share link');
				}

				const payload = await response.json();
				sharePath = payload.sharePath;
				await invalidateAll();
			}

			if (!sharePath) {
				throw new Error('Share path missing');
			}

			await navigator.clipboard.writeText(new URL(sharePath, $page.url.origin).toString());
		} catch (error) {
			actionError = error instanceof Error ? error.message : 'Unable to share chat';
		} finally {
			isSharePending = false;
		}
	}

	async function deleteChat() {
		isRemovePending = true;
		actionError = '';

		try {
			const response = await fetch('/api/chat', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id: chat.id })
			});

			if (!response.ok) {
				throw new Error('Failed to delete chat');
			}

			isDeleteDialogOpen = false;
			await invalidateAll();

			if ($page.params.id === chat.id) {
				await goto('/');
			}
		} catch (error) {
			actionError = error instanceof Error ? error.message : 'Unable to delete chat';
		} finally {
			isRemovePending = false;
		}
	}
</script>

<div class="space-x-1">
	<Tooltip>
		<TooltipTrigger>
			<Button
				variant="ghost"
				class="h-6 w-6 p-0 hover:bg-background"
				on:click={() => (isShareDialogOpen = true)}
			>
				<IconShare />
				<span class="sr-only">Share</span>
			</Button>
		</TooltipTrigger>
		<TooltipContent>Share chat</TooltipContent>
	</Tooltip>
	<Tooltip>
		<TooltipTrigger>
			<Button
				variant="ghost"
				class="h-6 w-6 p-0 hover:bg-background"
				disabled={isRemovePending}
				on:click={() => (isDeleteDialogOpen = true)}
			>
				<IconTrash />
				<span class="sr-only">Delete</span>
			</Button>
		</TooltipTrigger>
		<TooltipContent>Delete chat</TooltipContent>
	</Tooltip>

	<Dialog bind:open={isShareDialogOpen}>
		<DialogContent>
			<DialogHeader>
				<DialogTitle>Share link to chat</DialogTitle>
				<DialogDescription>
					Anyone with the URL will be able to view the shared chat.
				</DialogDescription>
			</DialogHeader>
			<div class="space-y-1 rounded-md border p-4 text-sm">
				<div class="font-medium">{chat.title}</div>
				<div class="text-muted-foreground">
					{formatDate(chat.createdAt)} · {chat.messages.length} messages
				</div>
			</div>
			{#if actionError}
				<p class="text-sm text-destructive">{actionError}</p>
			{/if}
			<DialogFooter class="items-center">
				{#if sharePath}
					<a
						href={sharePath}
						class={cn(badgeVariants({ variant: 'secondary' }), 'mr-auto')}
						target="_blank"
					>
						<IconUsers class="mr-2" />
						{shareUrl}
					</a>
				{/if}
				<Button disabled={isSharePending} on:click={copyShareLink}>
					{#if isSharePending}
						<IconSpinner class="mr-2 animate-spin" />
						Copying...
					{:else}
						Copy link
					{/if}
				</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>

	<AlertDialog bind:open={isDeleteDialogOpen}>
		<AlertDialogContent>
			<AlertDialogHeader>
				<AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
				<AlertDialogDescription>
					This will permanently delete your chat message and remove your data from our servers.
				</AlertDialogDescription>
			</AlertDialogHeader>
			{#if actionError}
				<p class="text-sm text-destructive">{actionError}</p>
			{/if}
			<AlertDialogFooter>
				<AlertDialogCancel disabled={isRemovePending}>Cancel</AlertDialogCancel>
				<AlertDialogAction
					disabled={isRemovePending}
					on:click={(event) => {
						event.preventDefault();
						deleteChat();
					}}
				>
					{#if isRemovePending}
						<IconSpinner class="mr-2 animate-spin" />
					{/if}
					Delete
				</AlertDialogAction>
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
</div>
