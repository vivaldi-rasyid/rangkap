import { page } from '$app/state';
import { words } from '#lib/words/index.ts';

/** The texts in the reader's language. Changing the language loads the page again, so this doesn't change underneath one. */
export const useWords = () => words[page.data.lang ?? 'en'];
