<script lang="ts">
	import { page } from '$app/state';
	import Mark from '#lib/ui/Mark.svelte';
</script>

<svelte:head><title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} | Rangkap</title></svelte:head>
<header class="binding"><div class="bar"><a class="name" href="/"><Mark />Rangkap</a></div></header>
<main class="house">
	<h1>{page.status === 404 ? 'This page isn’t in the pad' : 'Something went wrong'}</h1>
	<p>{page.status === 404 ? 'The address may be mistyped, or the page was never there.' : page.error?.message}</p>
	<p><a href="/house">Open your house</a></p>
</main>
