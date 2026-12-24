<script lang="ts">
	import Binding from '#lib/ui/Binding.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Maker from '#lib/ui/Maker.svelte';
	import { send, type Failure } from '#lib/ui/send.ts';
	import { useWords } from '#lib/ui/words.ts';
	let { data } = $props();
	const book = $derived(data.book), here = $derived(book.people.filter((p) => !p.left)), gone = $derived(book.people.filter((p) => p.left));
	const words = useWords(), t = words.people;
	let name = $state(''), busy = $state(false), failure = $state<Failure>(null), refused = $state<{ id: string; message: string } | null>(null);
</script>

<svelte:head><title>{t.title(book.house)} | Rangkap</title></svelte:head>
<Binding {book} here="people" />

<main class="house">
	<h1>{t.who(book.house)}</h1>
	<ul class="residents">
		{#each here as p (p.id)}
			<li>
				<span class="written">{p.id === book.me ? words.me(p.name) : p.name}</span>
				<span class="state">{p.balance === 0 ? t.even : p.balance > 0 ? t.gets(p.balance) : t.owes(-p.balance)}</span>
				{#if p.id !== book.me}
					<form method="POST" action="?/remove" {@attach send({ busy: (b) => (busy = b), failed: (f) => (refused = f ? { id: p.id, message: f.message } : null) })}>
						<input type="hidden" name="id" value={p.id} />
						<button class="plain" disabled={busy}>{t.leaves(p.name)}</button>
					</form>
				{/if}
				{#if refused?.id === p.id}<p class="wrong" role="alert">{refused.message}</p>{/if}
			</li>
		{/each}
	</ul>
	<form class="add" method="POST" action="?/add" {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f), done: () => (name = '') })}>
		<Field label={t.new} name="name" {failure}>
			{#snippet children(a)}<input {...a} name="name" class="written" bind:value={name} maxlength="30" required autocomplete="off" placeholder={t.name} />{/snippet}
		</Field>
		<button class="main" disabled={busy}>{t.add}</button>
	</form>
	<p class="hint">{t.hint}</p>
	{#if gone.length}<p>{t.gone(gone.map((p) => p.name).join(', '))}</p>{/if}
</main>

<Maker />
