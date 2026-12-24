<script lang="ts">
	import { digits } from '#lib/money.ts';
	import Binding from '#lib/ui/Binding.svelte';
	import Field from '#lib/ui/Field.svelte';
	import Maker from '#lib/ui/Maker.svelte';
	import { send, type Failure } from '#lib/ui/send.ts';
	let { data } = $props();
	const book = $derived(data.book), here = $derived(book.people.filter((p) => !p.left)), gone = $derived(book.people.filter((p) => p.left));
	let name = $state(''), busy = $state(false), failure = $state<Failure>(null), refused = $state<{ id: string; message: string } | null>(null);
</script>

<svelte:head><title>People in {book.house} | Rangkap</title></svelte:head>
<Binding {book} here="people" />

<main class="house">
	<h1>Who lives in {book.house}</h1>
	<ul class="residents">
		{#each here as p (p.id)}
			<li>
				<span class="written">{p.name}{p.id === book.me ? ' (you)' : ''}</span>
				<span class="state">{p.balance === 0 ? 'Even' : p.balance > 0 ? `Gets ${digits(p.balance)} back` : `Owes ${digits(-p.balance)}`}</span>
				{#if p.id !== book.me}
					<form method="POST" action="?/remove" {@attach send({ busy: (b) => (busy = b), failed: (f) => (refused = f ? { id: p.id, message: f.message } : null) })}>
						<input type="hidden" name="id" value={p.id} />
						<button class="plain" disabled={busy}>{p.name} moves out</button>
					</form>
				{/if}
				{#if refused?.id === p.id}<p class="wrong" role="alert">{refused.message}</p>{/if}
			</li>
		{/each}
	</ul>
	<form class="add" method="POST" action="?/add" {@attach send({ busy: (b) => (busy = b), failed: (f) => (failure = f), done: () => (name = '') })}>
		<Field label="Someone new moves in" name="name" {failure}>
			{#snippet children(a)}<input {...a} name="name" class="written" bind:value={name} maxlength="30" required autocomplete="off" placeholder="Their name" />{/snippet}
		</Field>
		<button class="main" disabled={busy}>Add to the house</button>
	</form>
	<p class="hint">Someone can move out once they’re even. Their old lines stay, so nobody else’s sums change.</p>
	{#if gone.length}<p>Moved out: {gone.map((p) => p.name).join(', ')}</p>{/if}
</main>

<Maker />
