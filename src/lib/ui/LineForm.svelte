<script lang="ts">
	import { categories } from '#lib/categories.ts';
	import { digits, parseAmount } from '#lib/money.ts';
	import { sharesFor, type SplitMode } from '#lib/split.ts';
	import type { Book, Line } from '#lib/server/book.ts';
	import Field from './Field.svelte';
	import Sheet from './Sheet.svelte';
	import { send, type Failure } from './send.ts';

	let { book, to, line, ticking = false, onclose, ondone }: { book: Book; to: (action: string) => string; line: Line | null; ticking?: boolean; onclose: () => void; ondone: (message: string, id: string | null) => void } = $props();

	// The form keeps its own copy, so a refresh behind it doesn't wipe what someone is typing.
	// svelte-ignore state_referenced_locally
	const start = line, now = book, { me, today, nextNo } = now, isDone = ticking || start?.doneOn != null;
	const people = now.people.filter((p) => !p.left || start?.shares.some((s) => s.id === p.id) || start?.doer === p.id || start?.paidBy === p.id);
	const startCost = start?.amount ?? start?.estimate ?? null;

	let title = $state(start?.title ?? '');
	let cost = $state(startCost === null ? '' : digits(startCost));
	let mode = $state<SplitMode>(start?.mode ?? 'even');
	let repeats = $state<string>(start?.repeats ?? 'none');
	let rows = $state(people.map((p) => {
		const share = start?.shares.find((s) => s.id === p.id);
		return { id: p.id, name: p.id === me ? `${p.name} (you)` : p.name, on: start?.shares.length ? share !== undefined : !p.left, parts: start?.mode === 'parts' && share ? String(share.value) : '1', exact: start?.mode === 'exact' && share ? digits(share.value) : '' };
	}));
	let busy = $state(false), failure = $state<Failure>(null), sure = $state(false), gone = false;

	const total = $derived(cost.trim() ? parseAmount(cost) : null);
	const chosen = $derived(rows.filter((r) => r.on));
	const values = $derived(chosen.map((r) => ({ id: r.id, value: mode === 'even' ? 1 : mode === 'parts' ? (/^\d{1,2}$/.test(r.parts.trim()) ? Number(r.parts) : 0) : (parseAmount(r.exact) ?? 0) })));
	const shares = $derived(total && mode !== 'exact' && values.length && values.every((v) => v.value > 0) ? sharesFor(mode, total, values, start?.no ?? nextNo) : null);
	const left = $derived((total ?? 0) - values.reduce((s, v) => s + v.value, 0));
	const heading = $derived(ticking ? 'What did it cost?' : start ? `Line ${start.no}` : 'New line');

	function done() {
		const mine = shares?.find((s) => s.id === me)?.amount ?? (mode === 'exact' ? values.find((v) => v.id === me)?.value : undefined);
		const message = gone ? `${title} is deleted.` : ticking ? `${title} is ticked${total ? ` and went through to Money and Split. Your part is ${digits(mine ?? 0)}` : ''}.` : start ? `${title} is saved.` : `${title} is on the list.`;
		ondone(message, ticking ? start!.id : null);
	}
</script>

<Sheet title={heading} {onclose}>
	<!-- A line that was just ticked is in this month, so that is the month to show. -->
	<form method="POST" action={ticking ? '?/save' : to('save')} {@attach send({ busy: (b) => (busy = b), failed: (f) => { failure = f; if (f) gone = false; }, done })}>
		{#if start}<input type="hidden" name="id" value={start.id} />{/if}
		<input type="hidden" name="version" value={start?.version ?? 0} />
		{#if isDone}<input type="hidden" name="done" value="1" />{/if}
		{#if failure && !failure.field}<p class="wrong" role="alert">{failure.message}</p>{/if}

		{#if ticking}
			<p class="written">{title}</p>
			<input type="hidden" name="title" value={title} />
			<input type="hidden" name="due" value={start!.due ?? ''} />
			<input type="hidden" name="repeats" value={repeats} />
			<input type="hidden" name="doer" value={start!.doer ?? ''} />
			<input type="hidden" name="category" value={start!.category} />
		{:else}
			<Field label="What needs doing?" name="title" {failure}>
				{#snippet children(a)}<input {...a} name="title" class="written" data-first={start ? undefined : true} bind:value={title} maxlength="80" required autocomplete="off" />{/snippet}
			</Field>
			<div class="pair">
				<Field label="Who does it?" name="doer" {failure}>
					{#snippet children(a)}
						<select {...a} name="doer" value={start?.doer ?? ''}>
							<option value="">Anyone</option>
							{#each people as p (p.id)}<option value={p.id}>{p.id === me ? `${p.name} (you)` : p.name}</option>{/each}
						</select>
					{/snippet}
				</Field>
				<Field label="Due" name="due" {failure}>
					{#snippet children(a)}<input {...a} type="date" name="due" value={start?.due ?? ''} required={repeats !== 'none'} />{/snippet}
				</Field>
				<Field label="Comes back" name="repeats" {failure}>
					{#snippet children(a)}
						<select {...a} name="repeats" bind:value={repeats}>
							<option value="none">Only once</option><option value="weekly">Every week</option><option value="monthly">Every month</option>
						</select>
					{/snippet}
				</Field>
			</div>
		{/if}

		<div class="pair">
			<Field label={isDone ? 'It cost (Rp)' : 'Costs about (Rp)'} name="cost" {failure} hint={isDone ? 'Leave empty if it was free.' : 'Leave empty if it’s free.'}>
				{#snippet children(a)}<input {...a} name="cost" class="amount" data-first={ticking || undefined} inputmode="decimal" bind:value={cost} autocomplete="off" />{/snippet}
			</Field>
			{#if isDone}
				<Field label="Who paid?" name="paidBy" {failure}>
					{#snippet children(a)}
						<select {...a} name="paidBy" value={start?.paidBy ?? me}>{#each people as p (p.id)}<option value={p.id}>{p.id === me ? `${p.name} (you)` : p.name}</option>{/each}</select>
					{/snippet}
				</Field>
				<Field label="Done on" name="doneOn" {failure}>
					{#snippet children(a)}<input {...a} type="date" name="doneOn" value={start?.doneOn ?? today} max={today} required />{/snippet}
				</Field>
			{/if}
			{#if !ticking && cost.trim()}
				<Field label="Kind of cost" name="category" {failure}>
					{#snippet children(a)}<select {...a} name="category" value={start?.category ?? 'home'}>{#each Object.entries(categories) as [key, name] (key)}<option value={key}>{name}</option>{/each}</select>{/snippet}
				</Field>
			{/if}
		</div>

		{#if cost.trim()}
			<fieldset class="split">
				<legend>Who shares it?</legend>
				<div class="choices" role="radiogroup" aria-label="How to split it">
					{#each [['even', 'Evenly'], ['parts', 'By parts'], ['exact', 'Exact amounts']] as [value, name] (value)}
						<label><input type="radio" name="mode" {value} bind:group={mode} /><span>{name}</span></label>
					{/each}
				</div>
				<ul>
					{#each rows as r (r.id)}
						{const share = $derived(shares?.find((s) => s.id === r.id))}
						<li>
							<label class="who"><input type="checkbox" name="share" value={r.id} bind:checked={r.on} /><span>{r.name}</span></label>
							{#if r.on && mode === 'parts'}<input class="amount parts" name="value:{r.id}" aria-label="Parts for {r.name}" inputmode="numeric" maxlength="2" bind:value={r.parts} />{/if}
							{#if r.on && mode === 'exact'}<input class="amount" name="value:{r.id}" aria-label="Amount for {r.name}" inputmode="decimal" bind:value={r.exact} />
							{:else}<output class="amount">{r.on && share ? digits(share.amount) : ''}</output>{/if}
						</li>
					{/each}
				</ul>
				{#if failure?.field === 'people'}<p class="wrong" role="alert">{failure.message}</p>
				{:else if !chosen.length}<p class="wrong">Pick at least one person.</p>
				{:else if total === null}<p class="hint">Write the cost as a whole amount, such as 286,000 or 286k.</p>
				{:else if mode === 'exact' && left !== 0}<p class="wrong">{left > 0 ? `${digits(left)} still to divide.` : `${digits(-left)} too much.`}</p>
				{:else}<p class="hint">Adds up to {digits(total)}.</p>{/if}
			</fieldset>
		{:else}
			<!-- A free job still remembers who it is for, in case it turns out to cost something. -->
			{#each chosen as r (r.id)}<input type="hidden" name="share" value={r.id} />{/each}
		{/if}

		<div class="buttons">
			<button class="main" disabled={busy}>{busy ? 'Saving' : ticking ? 'Tick it off' : start ? 'Save changes' : 'Put it on the list'}</button>
			{#if start && !ticking}
				{#if sure}
					<button class="plain wrong" formaction={to('remove')} formnovalidate disabled={busy} onclick={() => (gone = true)}>Yes, delete line {start.no}</button>
					<button type="button" class="plain" onclick={() => (sure = false)}>Keep it</button>
				{:else}<button type="button" class="plain" onclick={() => (sure = true)}>Delete</button>{/if}
			{/if}
		</div>
	</form>
</Sheet>
