export type Lang = 'en' | 'id';
export const isLang = (value: unknown): value is Lang => value === 'en' || value === 'id';

/** The first language in the browser's list that Rangkap speaks. Some old systems still call Indonesian "in". */
export function pickLang(accepted: string | null): Lang {
	const known = accepted?.toLowerCase().match(/(?:^|,)\s*(en|id|in)\b/);
	return !known || known[1] === 'en' ? 'en' : 'id';
}
