<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { tick } from 'svelte';
	import { navigating, page } from '$app/state';
	import type { Line } from '#lib/server/book.ts';
	import Binding from '#lib/ui/Binding.svelte';
	import LineForm from '#lib/ui/LineForm.svelte';
	import Maker from '#lib/ui/Maker.svelte';
	import PocketForm from '#lib/ui/PocketForm.svelte';
	import { send, type Failure } from '#lib/ui/send.ts';

	import { useWords } from '#lib/ui/words.ts';

	let { data } = $props();
	const words = useWords(), t = words.pad, { digits, rupiah, shortDay, monthName, sheets } = words;
	const book = $derived(data.book), money = $derived(book.money), me = $derived(book.me);
	const sheet = $derived((Object.keys(sheets) as (keyof typeof sheets)[]).find((s) => s === page.url.searchParams.get('sheet')) ?? 'todo');

	let form = $state<{ kind: 'line'; line: Line | null; ticking: boolean } | { kind: 'pocket' } | null>(null);
	let note = $state<{ text: string; bad?: boolean } | null>(null);
	let through = $state<string | null>(null); // the line whose ink is going through right now
	let busy = $state(false);

	const own = (id: string | null) => book.people.find((p) => p.id === id)?.name ?? '';
	/** What to call someone at the start of a sentence, and inside one. */
	const name = (id: string | null) => (id === me ? words.You : own(id));
	const mid = (id: string | null) => (id === me ? words.you : own(id));
	const titleOf = (l: Line) => (l.kind === 'payback' ? t.paidBackLine(own(l.paidBy), own(l.shares[0]!.id)) : l.title);
	const my = (l: Line) => l.shares.find((s) => s.id === me)?.amount ?? 0;
	const mine = $derived(book.transfers.filter((t) => t.from === me || t.to === me));
	const open = $derived(book.open.length + mine.length); // paying someone back is a job too
	const balance = $derived(book.people.find((p) => p.id === me)!.balance);

	// Finished lines and private money share one list by day. Private lines exist on the pink sheet only.
	const past = $derived([
		...book.done.map((line) => ({ key: line.id, day: line.doneOn!, line, entry: null })),
		...money.pocket.map((entry) => ({ key: entry.id, day: entry.on, line: null, entry }))
	].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)));
	const most = $derived(Math.max(1, ...money.spent.map((s) => s.amount)));

	const link = (change: Record<string, string | null>) => {
		const q = new URLSearchParams(page.url.searchParams.toString());
		for (const [k, v] of Object.entries(change)) if (v === null) q.delete(k); else q.set(k, v);
		return `?${q}`;
	};
	/** The address a form is sent to. It keeps the sheet and month that are open. */
	const to = (action: string) => `?/${action}${page.url.search.replace(/^\?/, '&')}`;

	let pad: HTMLElement;
	let at = 0; // which box was used last, so the keyboard stays in the list when its line moves away

	async function say(text: string, id: string | null = null) {
		note = { text }; through = id; form = null;
		await tick();
		if (id) {
			const row = document.getElementById(id);
			row?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
			row?.querySelector<HTMLElement>('.box')?.focus({ preventScroll: true });
		} else if (document.activeElement === document.body) {
			const boxes = pad.querySelectorAll<HTMLElement>('.box');
			boxes[Math.min(at, boxes.length - 1)]?.focus({ preventScroll: true });
		}
	}
	const remember = (e: Event) => {
		const box = (e.target as Element).closest('.box');
		if (box) at = [...pad.querySelectorAll('.box')].indexOf(box);
	};
	const quick = (text: string, id: string | null = null) => send({ busy: (b) => (busy = b), done: () => say(text, id), failed: (f: Failure) => { if (f) note = { text: f.message, bad: true }; } });
	const splitText = (l: Line) => {
		if (l.shares.length === 1) return t.allFor(mid(l.shares[0]!.id));
		return l.shares.map((s) => `${name(s.id)} ${digits(s.amount)}`).join(', ');
	};

	$effect(() => {
		// Someone else in the house may have ticked things while this page was in the background.
		const look = () => { if (document.visibilityState === 'visible' && !form) refreshAll(); };
		document.addEventListener('visibilitychange', look);
		return () => document.removeEventListener('visibilitychange', look);
	});
	$effect(() => {
		if (me) note = null; // a message for one person is not for the next
	});
	$effect(() => {
		if (!note) return;
		const timer = setTimeout(() => (note = null), 8000);
		return () => clearTimeout(timer);
	});
</script>

<svelte:head><title>{sheets[sheet]}, {book.house} | Rangkap</title></svelte:head>

<Binding {book} here="pad" />

<main class="pad" data-sheet={sheet} bind:this={pad} onclickcapture={remember}>
	<div class="row heads">
		<section class="cell todo">
			<h1>{sheets.todo}</h1>
			<p class="figure">{open} <span>{t.linesOpen(open)}</span></p>
			<button class="main" onclick={() => (form = { kind: 'line', line: null, ticking: false })}>{t.write}</button>
		</section>
		<section class="cell money">
			<h2>{sheets.money}</h2>
			<p class="figure">{rupiah(money.free)} <span>{t.freeUntil(money.until)}</span></p>
			<dl>
				<div><dt>{t.have}</dt><dd>{digits(money.cash)}</dd></div>
				{#if money.owes}<div><dt>{t.owe}</dt><dd>{digits(-money.owes)}</dd></div>{/if}
				{#if money.reserved}<div><dt>{t.openPart}</dt><dd>{digits(-money.reserved)}</dd></div>{/if}
				{#if money.coming}<div class="thin"><dt>{t.coming}</dt><dd>{digits(money.coming)}</dd></div>{/if}
			</dl>
			<button onclick={() => (form = { kind: 'pocket' })}>{t.addOwn}</button>
			<form class="payday" method="POST" action={to('payday')} {@attach quick(t.paydayChanged)}>
				<label for="payday">{t.payday}</label>
				<select id="payday" name="payday" value={String(money.payday)} onchange={(e) => e.currentTarget.form!.requestSubmit()}>
					{#each { length: 31 }, d}<option value={String(d + 1)}>{d + 1}</option>{/each}
				</select>
			</form>
		</section>
		<section class="cell split">
			<h2>{sheets.split}</h2>
			{#if balance < 0}<p class="figure">{rupiah(-balance)} <span>{t.toPay}</span></p>
			{:else if balance > 0}<p class="figure">{rupiah(balance)} <span>{t.toGet}</span></p>
			{:else}<p class="figure">{t.even} <span>{t.oweNothing}</span></p>{/if}
			{#if book.transfers.length}
				<h3>{t.settles}</h3>
				<ul class="settle">
					{#each book.transfers as x (x.from + x.to)}<li><span class="written">{t.pays(name(x.from), mid(x.to), x.from === me)}</span><b>{digits(x.amount)}</b></li>{/each}
				</ul>
				<p class="hint">{t.payments(book.transfers.length)}</p>
			{:else}<p class="hint">{t.nobodyOwes}</p>{/if}
		</section>
	</div>

	<ul class="lines" aria-label={t.openLines}>
		{#each mine as x (x.from + x.to)}
			{const out = $derived(x.from === me)}
			{const title = $derived(out ? t.payTo(own(x.to)) : t.paysYou(own(x.from)))}
			<li class="row">
				<div class="cell todo">
					<form method="POST" action={to('payback')} {@attach quick(out ? t.nowEven(own(x.to)) : t.gotBack(own(x.from)))}>
						<input type="hidden" name="from" value={x.from} /><input type="hidden" name="to" value={x.to} /><input type="hidden" name="amount" value={x.amount} />
						<button class="box" disabled={busy} aria-label={out ? t.tickPaid(own(x.to)) : t.tickGot(own(x.from))}></button>
					</form>
					<div><p class="title written">{title}</p><p class="meta">{out ? t.whenPaid : t.whenGot}</p></div>
				</div>
				<div class="cell money"><p class="copy written">{title}</p><b class="thin">{out ? '' : '+'}{digits(x.amount)}</b><p class="meta">{out ? t.out : t.in}</p></div>
				<div class="cell split"><p class="copy written">{title}</p><b class="thin">{digits(x.amount)}</b><p class="meta">{out ? t.settlesYours : t.settlesPart(own(x.from))}</p></div>
			</li>
		{/each}

		{#each book.open as l (l.id)}
			{const late = $derived(l.due !== null && l.due < book.today)}
			<li class={["row", { free: l.estimate === null }]}>
				<div class="cell todo">
					{#if l.estimate === null}
						<form method="POST" action={to('tick')} {@attach quick(t.ticked(l.title))}>
							<input type="hidden" name="id" value={l.id} /><input type="hidden" name="version" value={l.version} />
							<button class="box" disabled={busy} aria-label={t.tick(l.title)}></button>
						</form>
					{:else}<button class="box" aria-label={t.tickCost(l.title)} onclick={() => (form = { kind: 'line', line: l, ticking: true })}></button>{/if}
					<div>
						<p class="title"><button class="open written" onclick={() => (form = { kind: 'line', line: l, ticking: false })}>{l.title}</button> <span class="no">No. {l.no}</span></p>
						<p class="meta"><span class={{ late }}>{l.due ? words.due(l.due, book.today) : t.someDay}</span>, {l.doer ? mid(l.doer) : t.anyone}{l.repeats === 'none' ? '' : `, ${t[l.repeats]}`}</p>
					</div>
				</div>
				<div class="cell money">{#if l.estimate !== null}
					<p class="copy written">{l.title}</p><b class="thin">{my(l) ? digits(my(l)) : ''}</b>
					<p class="meta">{!my(l) ? t.notShared : l.due && l.due > money.until ? t.afterPayday : t.setAside}</p>
				{/if}</div>
				<div class="cell split">{#if l.estimate !== null}
					<p class="copy written">{l.title}</p><b class="thin">{digits(l.estimate)}</b>
					<p class="meta">{t.aboutFor(l.shares.length === book.people.filter((p) => !p.left).length ? null : l.shares.map((s) => mid(s.id)).join(', '), l.mode)}</p>
				{/if}</div>
			</li>
		{:else}
			<li class="row"><div class="cell todo"><p class="empty">{t.nothingLeft}</p></div><div class="cell money"></div><div class="cell split"></div></li>
		{/each}
	</ul>

	<div class="row month">
		<div class="cell todo"><h2>{t.doneIn(monthName(book.month))}</h2></div>
		<div class="cell money"><h2 class="again">{monthName(book.month)}</h2></div>
		<nav class="cell split" aria-label={t.month}>
			{#if book.months.older}<a href={link({ month: book.months.older })} data-sveltekit-reset="false">{monthName(book.months.older)}</a>{/if}
			{#if book.months.newer}<a href={link({ month: book.months.newer })} data-sveltekit-reset="false">{monthName(book.months.newer)}</a>{/if}
		</nav>
	</div>

	<ul class="lines past" aria-label={t.doneIn(monthName(book.month))}>
		{#each past as { key, line: l, entry } (key)}
			{#if l}
				<li id={l.id} class={["row", { free: l.amount === null, through: through === l.id }]}>
					<div class="cell todo">
						<form method="POST" action={to('untick')} {@attach quick(l.kind === 'payback' ? t.undone : t.openAgain(l.title))}>
							<input type="hidden" name="id" value={l.id} /><input type="hidden" name="version" value={l.version} />
							<button class="box ticked" disabled={busy} aria-label={t.undo(titleOf(l))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 12 6 7L21 4" /></svg></button>
						</form>
						<div>
							<p class="title">{#if l.kind === 'job'}<button class="open written" onclick={() => (form = { kind: 'line', line: l, ticking: false })}>{l.title}</button>{:else}<span class="written">{titleOf(l)}</span>{/if} <span class="no">No. {l.no}</span></p>
							<p class="meta">{shortDay(l.doneOn!)}{l.doer ? `, ${mid(l.doer)}` : ''}{l.changedBy !== l.paidBy && l.changedBy !== l.doer ? `, ${t.changedBy(mid(l.changedBy))}` : ''}</p>
						</div>
					</div>
					<div class="cell money">{#if l.amount !== null}
						<p class="copy written">{titleOf(l)}</p>
						{#if l.kind === 'payback'}
							<b>{l.paidBy === me ? digits(l.amount) : my(l) ? `+${digits(l.amount)}` : ''}</b><p class="meta">{l.paidBy === me ? t.out : my(l) ? t.in : t.between}</p>
						{:else}<b>{my(l) ? digits(my(l)) : ''}</b><p class="meta">{my(l) ? t.yourPart : t.notYours}, {l.paidBy === me ? t.youPaid(l.amount) : t.paid(own(l.paidBy))}</p>{/if}
					{/if}</div>
					<div class="cell split">{#if l.amount !== null}
						<p class="copy written">{titleOf(l)}</p><b>{digits(l.amount)}</b><p class="meta">{l.kind === 'payback' ? t.paidBack : splitText(l)}</p>
					{/if}</div>
				</li>
			{:else if entry}
				<li class="row private">
					<div class="cell todo"></div>
					<div class="cell money">
						<p class="copy written">{entry.title}</p><b>{entry.amount > 0 ? '+' : ''}{digits(Math.abs(entry.amount))}</b>
						<p class="meta">{shortDay(entry.on)}, {entry.amount > 0 ? t.cameIn : t.youSpent}, {t.onlyYours}</p>
						<form method="POST" action={to('unpocket')} {@attach quick(t.removed(entry.title))}><input type="hidden" name="id" value={entry.id} /><button class="plain" disabled={busy} aria-label={t.removeOne(entry.title)}>{t.remove}</button></form>
					</div>
					<div class="cell split"></div>
				</li>
			{/if}
		{:else}
			<li class="row"><div class="cell todo"><p class="empty">{t.nothingDone(monthName(book.month))}</p></div><div class="cell money"></div><div class="cell split"></div></li>
		{/each}
	</ul>

	<div class="row foot">
		<div class="cell todo"></div>
		<section class="cell money">
			<h3>{t.where(monthName(book.month))}</h3>
			{#if money.spent.length}
				<ul class="bars">
					{#each money.spent as s (s.category)}<li><span>{words.kinds[s.category]}</span><b>{digits(s.amount)}</b><i style:width="{Math.max(1, (100 * s.amount) / most)}%"></i></li>{/each}
				</ul>
				<p class="hint">{t.spent(money.spent.reduce((sum, s) => sum + s.amount, 0))}</p>
			{:else}<p class="hint">{t.nothingSpent}</p>{/if}
		</section>
		<div class="cell split"></div>
	</div>
</main>

<nav class="tabs" aria-label={t.sheets}>
	{#each Object.entries(sheets) as [key, label] (key)}
		<a class={key} href={link({ sheet: key === 'todo' ? null : key })} aria-current={sheet === key ? 'page' : undefined}>{label}</a>
	{/each}
</nav>

<p class={["note", { bad: note?.bad, shown: note || navigating.to }]} role="status">{note?.text ?? (navigating.to ? words.loading : '')}</p>

<Maker />

<!-- Every opening gets a fresh form, never one still filled in for another line. -->
{#key form}
	{#if form?.kind === 'line'}
		<LineForm {book} {to} line={form.line} ticking={form.ticking} onclose={() => (form = null)} ondone={say} />
	{:else if form?.kind === 'pocket'}
		<PocketForm {to} today={book.today} onclose={() => (form = null)} ondone={(text) => say(text)} />
	{/if}
{/key}
