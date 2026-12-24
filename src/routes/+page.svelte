<script lang="ts">
	import { parseAmount } from '#lib/money.ts';
	import { sharesFor } from '#lib/split.ts';
	import Language from '#lib/ui/Language.svelte';
	import Maker from '#lib/ui/Maker.svelte';
	import Mark from '#lib/ui/Mark.svelte';
	import { send, type Failure } from '#lib/ui/send.ts';
	import { useWords } from '#lib/ui/words.ts';
	let { data } = $props();
	const words = useWords(), t = words.front, { digits } = words;

	const names = [words.You, 'Dimas', 'Sari', 'Oka'];
	let title = $state(t.example), price = $state(digits(286_000)), count = $state(3), ticked = $state(false);
	let busy = $state(false), failure = $state<Failure>(null);
	const total = $derived(parseAmount(price) || null);
	const shares = $derived(total ? sharesFor('even', total, names.slice(0, count).map((id) => ({ id, value: 1 })))! : []);
	const what = $derived(title.trim() || t.something);
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
</svelte:head>

<header class="binding">
	<div class="bar">
		<a class="name" href="/" aria-current="page"><Mark />Rangkap</a>
		<nav aria-label={t.nav}><a href="https://www.linkedin.com/in/mvivaldirasyid/"><span class="by">{t.madeBy}&nbsp;</span>vivaldi-rasyid</a></nav>
		<Language />
	</div>
</header>

<main class="front">
	<div class="row hero">
		<section class="cell todo">
			<h1 class="written">{t.once}</h1>
			<p class="lead">{t.lead}</p>
			<form method="POST" action="?/demo" {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f) })}>
				<button class="main" disabled={busy}>{busy ? t.preparing : data.open ? t.again : t.open}</button>
				{#if data.open}<a href="/house">{t.back}</a>{/if}
			</form>
			{#if failure}<p class="wrong" role="alert">{failure.message}</p>
			{:else if data.ended}<p role="status">{t.ended}</p>
			{:else}<p class="hint">{t.noAccount}</p>{/if}
		</section>
		<div class="cell money" aria-hidden="true"><p class="echo written">{t.once}</p></div>
		<div class="cell split" aria-hidden="true"><p class="echo written">{t.once}</p></div>
	</div>

	<div class={["row try", { through: ticked }]}>
		<section class="cell todo" aria-label={t.try}>
			<h2>{t.try}</h2>
			<div class="line">
				<button class={["box", { ticked }]} aria-pressed={ticked} aria-label={words.pad.tick(what)} disabled={!total} onclick={() => (ticked = !ticked)}>{#if ticked}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 12 6 7L21 4" /></svg>{/if}</button>
				<div class="field"><label for="what">{words.line.what}</label><input id="what" class="written" bind:value={title} maxlength="40" autocomplete="off" /></div>
			</div>
			<div class="pair">
				<div class="field"><label for="price">{t.price}</label><input id="price" class="amount" inputmode="decimal" bind:value={price} autocomplete="off" /></div>
				<div class="field"><label for="count">{t.sharedBy}</label><select id="count" bind:value={count}>{#each [2, 3, 4] as n (n)}<option value={n}>{t.people(n)}</option>{/each}</select></div>
			</div>
			<p class={total ? 'hint' : 'wrong'}>{!total ? t.needAmount : ticked ? t.look : t.now}</p>
		</section>
		<section class="cell money" aria-live="polite">
			<h2>{words.sheets.money}</h2>
			{#if ticked && total}
				<p class="copy written">{what}</p>
				<dl><div><dt>{t.youPaid}</dt><dd>{digits(total)}</dd></div><div><dt>{t.yourPart}</dt><dd>{digits(shares[0]!.amount)}</dd></div><div><dt>{t.comesBack}</dt><dd>{digits(total - shares[0]!.amount)}</dd></div></dl>
			{:else}<p class="copy written thin">{what}</p><p class="thin">{t.aside(total ? shares[0]!.amount : null)}</p>{/if}
		</section>
		<section class="cell split" aria-live="polite">
			<h2>{words.sheets.split}</h2>
			{#if ticked && total}
				<p class="copy written">{what}</p>
				<dl>{#each shares as s (s.id)}<div><dt>{s.id}</dt><dd>{digits(s.amount)}</dd></div>{/each}<div class="sum"><dt>{t.addsUp}</dt><dd>{digits(total)}</dd></div></dl>
			{:else}<p class="copy written thin">{what}</p><p class="thin">{t.plan}</p>{/if}
		</section>
	</div>

	<div class="row facts">
		{#each Object.keys(words.sheets) as sheet, i (sheet)}<section class="cell {sheet}"><h2>{t.facts[i]![0]}</h2><p>{t.facts[i]![1]}</p></section>{/each}
	</div>
</main>

<Maker />
