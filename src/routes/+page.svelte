<script lang="ts">
	import { digits, parseAmount } from '#lib/money.ts';
	import { sharesFor } from '#lib/split.ts';
	import Maker from '#lib/ui/Maker.svelte';
	import Mark from '#lib/ui/Mark.svelte';
	import { send, type Failure } from '#lib/ui/send.ts';
	let { data } = $props();

	const names = ['You', 'Dimas', 'Sari', 'Oka'];
	let title = $state('Rice cooker'), price = $state('286,000'), count = $state(3), ticked = $state(false);
	let busy = $state(false), failure = $state<Failure>(null);
	const total = $derived(parseAmount(price) || null);
	const shares = $derived(total ? sharesFor('even', total, names.slice(0, count).map((id) => ({ id, value: 1 })))! : []);
	const what = $derived(title.trim() || 'Something');
</script>

<svelte:head>
	<title>Rangkap: chores, money and shared bills on one pad</title>
	<meta name="description" content="For people who share a home. Write a job once. When it’s done, what it cost and who owes whom are filled in too." />
</svelte:head>

<header class="binding">
	<div class="bar">
		<a class="name" href="/" aria-current="page"><Mark />Rangkap</a>
		<nav aria-label="Main"><a href="https://www.linkedin.com/in/mvivaldirasyid/">Made by Vivaldi Rasyid</a></nav>
	</div>
</header>

<main class="front">
	<div class="row hero">
		<section class="cell todo">
			<h1 class="written">Write it once</h1>
			<p class="lead">Rangkap is a shared list for people who live together. Tick a job, and what it cost and who owes whom are written down too.</p>
			<form method="POST" action="?/demo" {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f) })}>
				<button class="main" disabled={busy}>{busy ? 'Preparing your house' : data.open ? 'Start a fresh demo house' : 'Open the demo house'}</button>
				{#if data.open}<a href="/house">Back to your house</a>{/if}
			</form>
			{#if failure}<p class="wrong" role="alert">{failure.message}</p>
			{:else if data.ended}<p role="status">That demo house has been cleared away. Open a new one.</p>
			{:else}<p class="hint">No account needed. You get your own copy for a day.</p>{/if}
		</section>
		<div class="cell money" aria-hidden="true"><p class="echo written">Write it once</p></div>
		<div class="cell split" aria-hidden="true"><p class="echo written">Write it once</p></div>
	</div>

	<div class={["row try", { through: ticked }]}>
		<section class="cell todo" aria-label="Try a line">
			<h2>Try a line</h2>
			<div class="line">
				<button class={["box", { ticked }]} aria-pressed={ticked} aria-label="Tick: {what}" disabled={!total} onclick={() => (ticked = !ticked)}>{#if ticked}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 12 6 7L21 4" /></svg>{/if}</button>
				<div class="field"><label for="what">What needs doing?</label><input id="what" class="written" bind:value={title} maxlength="40" autocomplete="off" /></div>
			</div>
			<div class="pair">
				<div class="field"><label for="price">Price (Rp)</label><input id="price" class="amount" inputmode="decimal" bind:value={price} autocomplete="off" /></div>
				<div class="field"><label for="count">Shared by</label><select id="count" bind:value={count}>{#each [2, 3, 4] as n (n)}<option value={n}>{n} people</option>{/each}</select></div>
			</div>
			<p class={total ? 'hint' : 'wrong'}>{!total ? 'Write a whole amount, such as 286,000.' : ticked ? 'Look at the other two sheets.' : 'Now tick the box.'}</p>
		</section>
		<section class="cell money" aria-live="polite">
			<h2>Money</h2>
			{#if ticked && total}
				<p class="copy written">{what}</p>
				<dl><div><dt>You paid</dt><dd>{digits(total)}</dd></div><div><dt>Your part</dt><dd>{digits(shares[0]!.amount)}</dd></div><div><dt>Comes back to you</dt><dd>{digits(total - shares[0]!.amount)}</dd></div></dl>
			{:else}<p class="copy written thin">{what}</p><p class="thin">About {total ? digits(shares[0]!.amount) : 'nothing'} of your money is set aside until it’s bought.</p>{/if}
		</section>
		<section class="cell split" aria-live="polite">
			<h2>Split</h2>
			{#if ticked && total}
				<p class="copy written">{what}</p>
				<dl>{#each shares as s (s.id)}<div><dt>{s.id}</dt><dd>{digits(s.amount)}</dd></div>{/each}<div class="sum"><dt>Adds up to</dt><dd>{digits(total)}</dd></div></dl>
			{:else}<p class="copy written thin">{what}</p><p class="thin">Nobody owes anything yet. A plan isn’t a debt.</p>{/if}
		</section>
	</div>

	<div class="row facts">
		<section class="cell todo"><h2>A debt is a job too</h2><p>If you paid, “Pay you back” appears on your housemates’ lists with the amount. They tick it and you’re even.</p></section>
		<section class="cell money"><h2>Your own money stays yours</h2><p>Pay, savings and private spending are on your pink sheet only. Housemates see what the house shares, and nothing else.</p></section>
		<section class="cell split"><h2>The odd rupiah takes turns</h2><p>286,000 doesn’t divide by three. The shares still add up to exactly the total, and a different person pays the extra rupiah each time.</p></section>
	</div>
</main>

<Maker />
