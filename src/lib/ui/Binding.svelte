<script lang="ts">
	// The bound top edge of the pad: where you are, and in the demo, who you are.
	import type { Book } from '#lib/server/book.ts';
	import Language from './Language.svelte';
	import Mark from './Mark.svelte';
	import { send } from './send.ts';
	import { useWords } from './words.ts';
	let { book, here }: { book: Book; here: 'pad' | 'people' } = $props();
	const hours = $derived(Math.max(1, Math.round((Date.parse(book.expiresAt) - Date.now()) / 3_600_000)));
	const t = useWords().top;
	let busy = $state(false);
</script>

<header class="binding">
	<div class="bar">
		<a class="name" href="/"><Mark /><span class="word">Rangkap</span></a>
		<nav aria-label={t.house}>
			<a href="/house" aria-current={here === 'pad' ? 'page' : undefined}>{book.house}</a>
			<a href="/house/people" aria-current={here === 'people' ? 'page' : undefined}>{t.people}</a>
		</nav>
		<Language />
	</div>
	<div class="demo">
		<p>{t.demo(hours)}</p>
		<form class="as" method="POST" action="/house?/as" {@attach send({ busy: (b) => (busy = b) })}>
			<span>{t.viewAs}</span>
			{#each book.people.filter((p) => !p.left) as p (p.id)}
				<button name="person" value={p.id} aria-pressed={p.id === book.me} disabled={busy}>{p.name}</button>
			{/each}
		</form>
		<form method="POST" action="/house?/leave"><button class="leave">{t.leave}</button></form>
	</div>
</header>
