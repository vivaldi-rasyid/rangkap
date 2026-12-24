<script lang="ts">
	import { page } from '$app/state';
	import Mark from '#lib/ui/Mark.svelte';
	import { useWords } from '#lib/ui/words.ts';
	import Language from '#lib/ui/Language.svelte';
	const t = useWords().lost;
</script>

<svelte:head><title>{page.status === 404 ? t.title : t.broken} | Rangkap</title></svelte:head>
<header class="binding"><div class="bar"><a class="name" href="/"><Mark />Rangkap</a><Language /></div></header>
<main class="house">
	<h1>{page.status === 404 ? t.heading : t.broken}</h1>
	<p>{page.status === 404 ? t.text : page.error?.message}</p>
	<p><a href="/house">{t.back}</a></p>
</main>
