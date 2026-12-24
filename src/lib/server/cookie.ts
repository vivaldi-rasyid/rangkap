import type { Cookies } from '@sveltejs/kit';

export const COOKIE = 'rangkap';
export const setSession = (cookies: Cookies, token: string) => cookies.set(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 24 * 3600 });
export const clearSession = (cookies: Cookies) => cookies.delete(COOKIE, { path: '/' });
