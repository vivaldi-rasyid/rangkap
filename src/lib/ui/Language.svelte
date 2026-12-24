<script lang="ts">
	// A plain form, so it works without JavaScript too. It names the other language in that language.
	import { page } from '$app/state';
	const other = $derived(page.data.lang === 'id' ? { lang: 'en', name: 'English', short: 'EN' } : { lang: 'id', name: 'Bahasa Indonesia', short: 'ID' });
</script>

<form class="language" method="POST" action="/language">
	<input type="hidden" name="back" value={page.url.pathname + page.url.search} />
	<button name="lang" value={other.lang} lang={other.lang} title={other.name}><span class="long">{other.name}</span><span class="short">{other.short}</span></button>
</form>
