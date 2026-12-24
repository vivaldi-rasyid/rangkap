<script lang="ts">
	import { categories } from '#lib/categories.ts';
	import Field from './Field.svelte';
	import Sheet from './Sheet.svelte';
	import { send, type Failure } from './send.ts';
	import { useWords } from './words.ts';
	let { to, today, onclose, ondone }: { to: (action: string) => string; today: string; onclose: () => void; ondone: (message: string) => void } = $props();
	const words = useWords(), t = words.pocket;
	let busy = $state(false), failure = $state<Failure>(null), way = $state('out');
</script>

<Sheet title={t.title} {onclose}>
	<form method="POST" action={to('pocket')} {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f), done: () => ondone(t.done) })}>
		<p class="hint">{t.hint}</p>
		{#if failure && !failure.field}<p class="wrong" role="alert">{failure.message}</p>{/if}
		<div class="choices" role="radiogroup" aria-label={t.way}>
			<label><input type="radio" name="way" value="out" bind:group={way} /><span>{t.out}</span></label>
			<label><input type="radio" name="way" value="in" bind:group={way} /><span>{t.in}</span></label>
		</div>
		<Field label={way === 'in' ? t.from : t.for} name="title" {failure}>
			{#snippet children(a)}<input {...a} name="title" class="written" data-first maxlength="80" required autocomplete="off" />{/snippet}
		</Field>
		<div class="pair">
			<Field label={t.amount} name="amount" {failure}>{#snippet children(a)}<input {...a} name="amount" class="amount" inputmode="decimal" required autocomplete="off" />{/snippet}</Field>
			<Field label={t.day} name="on" {failure}>{#snippet children(a)}<input {...a} type="date" name="on" value={today} max={today} required />{/snippet}</Field>
			{#if way === 'out'}
				<Field label={words.kindOfCost} name="category" {failure}>
					{#snippet children(a)}<select {...a} name="category">{#each categories as key (key)}<option value={key}>{words.kinds[key]}</option>{/each}</select>{/snippet}
				</Field>
			{:else}<input type="hidden" name="category" value="other" />{/if}
		</div>
		<div class="buttons"><button class="main" disabled={busy}>{busy ? words.saving : t.write}</button></div>
	</form>
</Sheet>
