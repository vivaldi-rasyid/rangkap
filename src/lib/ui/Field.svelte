<script lang="ts">
	import type { Snippet } from 'svelte';
	type Failure = { message: string; field?: string } | null;
	let { label, name, failure = null, hint, children }: { label: string; name: string; failure?: Failure; hint?: string; children: Snippet<[{ id: string; 'aria-invalid'?: 'true'; 'aria-describedby'?: string }]> } = $props();
	const id = $props.id();
	const wrong = $derived(failure?.field === name);
</script>

<div class="field">
	<label for={id}>{label}</label>
	{@render children({ id, 'aria-invalid': wrong ? 'true' : undefined, 'aria-describedby': wrong || hint ? `${id}-note` : undefined })}
	{#if wrong}<p id="{id}-note" class="wrong">{failure!.message}</p>
	{:else if hint}<p id="{id}-note" class="hint">{hint}</p>{/if}
</div>
