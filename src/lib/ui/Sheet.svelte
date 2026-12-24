<script lang="ts">
	// A form that lies on top of the pad. The browser's own dialog keeps focus inside and closes on Escape.
	import type { Snippet } from 'svelte';
	import { useWords } from './words.ts';
	let { title, onclose, children }: { title: string; onclose: () => void; children: Snippet } = $props();
	let dialog: HTMLDialogElement;
	$effect(() => {
		dialog.showModal();
		const first = dialog.querySelector<HTMLInputElement>('[data-first]');
		first?.focus();
		first?.select(); // a planned cost is usually typed over
	});
</script>

<dialog bind:this={dialog} {onclose} aria-labelledby="sheet-title">
	<header>
		<h2 id="sheet-title">{title}</h2>
		<button type="button" class="plain" onclick={() => dialog.close()}>{useWords().close}</button>
	</header>
	{@render children()}
</dialog>
