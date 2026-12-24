import type { Cookies } from '@sveltejs/kit';
import type { Lang } from '../lang.ts';

export const COOKIE = 'rangkap';
export const LANGUAGE = 'language';
export const setSession = (cookies: Cookies, token: string) => cookies.set(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 24 * 3600 });
export const clearSession = (cookies: Cookies) => cookies.delete(COOKIE, { path: '/' });
export const setLanguage = (cookies: Cookies, lang: Lang) => cookies.set(LANGUAGE, lang, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 365 * 24 * 3600 });
