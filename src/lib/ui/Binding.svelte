<script lang="ts">
	// The bound top edge of the pad: where you are, and in the demo, who you are.
	import type { Book } from '#lib/server/book.ts';
	import Mark from './Mark.svelte';
	import { send } from './send.ts';
	let { book, here }: { book: Book; here: 'pad' | 'people' } = $props();
	const hours = $derived(Math.max(1, Math.round((Date.parse(book.expiresAt) - Date.now()) / 3_600_000)));
	let busy = $state(false);
</script>

<header class="binding">
	<div class="bar">
		<a class="name" href="/"><Mark /><span class="word">Rangkap</span></a>
		<nav aria-label="House">
			<a href="/house" aria-current={here === 'pad' ? 'page' : undefined}>{book.house}</a>
			<a href="/house/people" aria-current={here === 'people' ? 'page' : undefined}>People</a>
		</nav>
	</div>
	<div class="demo">
		<p>Demo with made-up people. It’s deleted in {hours} {hours === 1 ? 'hour' : 'hours'}.</p>
		<form class="as" method="POST" action="/house?/as" {@attach send({ busy: (b) => (busy = b) })}>
			<span>View as</span>
			{#each book.people.filter((p) => !p.left) as p (p.id)}
				<button name="person" value={p.id} aria-pressed={p.id === book.me} disabled={busy}>{p.name}</button>
			{/each}
		</form>
		<form method="POST" action="/house?/leave"><button class="leave">Leave the demo</button></form>
	</div>
</header>
