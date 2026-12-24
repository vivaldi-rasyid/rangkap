<script lang="ts">
	import { categories } from '#lib/categories.ts';
	import Field from './Field.svelte';
	import Sheet from './Sheet.svelte';
	import { send, type Failure } from './send.ts';
	let { to, today, onclose, ondone }: { to: (action: string) => string; today: string; onclose: () => void; ondone: (message: string) => void } = $props();
	let busy = $state(false), failure = $state<Failure>(null), way = $state('out');
</script>

<Sheet title="Your own money" {onclose}>
	<form method="POST" action={to('pocket')} {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f), done: () => ondone('Written on your pink sheet. Nobody else sees it.') })}>
		<p class="hint">Only you can see this. It never reaches the white or the yellow sheet.</p>
		{#if failure && !failure.field}<p class="wrong" role="alert">{failure.message}</p>{/if}
		<div class="choices" role="radiogroup" aria-label="In or out">
			<label><input type="radio" name="way" value="out" bind:group={way} /><span>Money out</span></label>
			<label><input type="radio" name="way" value="in" bind:group={way} /><span>Money in</span></label>
		</div>
		<Field label={way === 'in' ? 'Where did it come from?' : 'What was it for?'} name="title" {failure}>
			{#snippet children(a)}<input {...a} name="title" class="written" data-first maxlength="80" required autocomplete="off" />{/snippet}
		</Field>
		<div class="pair">
			<Field label="Amount (Rp)" name="amount" {failure}>{#snippet children(a)}<input {...a} name="amount" class="amount" inputmode="decimal" required autocomplete="off" />{/snippet}</Field>
			<Field label="Day" name="on" {failure}>{#snippet children(a)}<input {...a} type="date" name="on" value={today} max={today} required />{/snippet}</Field>
			{#if way === 'out'}
				<Field label="Kind of cost" name="category" {failure}>
					{#snippet children(a)}<select {...a} name="category">{#each Object.entries(categories) as [key, name] (key)}<option value={key}>{name}</option>{/each}</select>{/snippet}
				</Field>
			{:else}<input type="hidden" name="category" value="other" />{/if}
		</div>
		<div class="buttons"><button class="main" disabled={busy}>{busy ? 'Saving' : 'Write it down'}</button></div>
	</form>
</Sheet>
