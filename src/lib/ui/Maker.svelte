<script lang="ts">
	// Who made this, on every page.
	import { useWords } from './words.ts';
	const t = useWords().maker;
</script>

<footer class="maker">
	<p>
		{t.by} <strong>Vivaldi Rasyid</strong>.
		<span class="links">
			<a href="https://www.linkedin.com/in/mvivaldirasyid/">{t.linkedin}</a>
			<a href="https://github.com/vivaldi-rasyid/rangkap">{t.code}</a>
		</span>
	</p>
	<p>{t.note}</p>
</footer>
