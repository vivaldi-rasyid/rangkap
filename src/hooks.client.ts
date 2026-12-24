import { isLang } from '#lib/lang.ts';
import { words } from '#lib/words/index.ts';
import type { HandleClientError } from '@sveltejs/kit/hooks';

export const handleError: HandleClientError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	console.error(error);
	const { lang } = document.documentElement;
	return { message: words[isLang(lang) ? lang : 'en'].lost.page };
};
