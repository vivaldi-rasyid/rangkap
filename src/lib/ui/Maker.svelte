<script lang="ts">
	// Who made this, on every page.
	import { useWords } from './words.ts';
	const t = useWords().maker;
</script>

<footer class="maker">
	<p>{t.by} <a href="https://www.linkedin.com/in/mvivaldirasyid/">vivaldi-rasyid</a></p>
	<p>{t.note}</p>
</footer>
