import { redirect } from '@sveltejs/kit';
import { clearSession } from '#lib/server/cookie.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies }) => {
	if (locals.actor) return;
	if (locals.token) clearSession(cookies);
	redirect(303, locals.token ? '/?ended' : '/');
};
