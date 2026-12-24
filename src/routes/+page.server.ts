import { fail, redirect } from '@sveltejs/kit';
import { setSession } from '#lib/server/cookie.ts';
import { createDemo } from '#lib/server/demo.ts';
import { words } from '#lib/words/index.ts';
import { Problem } from '#lib/server/problem.ts';
import { endSession, startSession } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => ({ open: locals.actor !== null, ended: url.searchParams.has('ended') && !locals.actor });

export const actions: Actions = {
	demo: async ({ locals, cookies, getClientAddress }) => {
		try {
			const actor = await createDemo(locals.db, getClientAddress(), locals.lang);
			if (locals.token) await endSession(locals.db, locals.token);
			setSession(cookies, await startSession(locals.db, actor));
		} catch (e) {
			if (e instanceof Problem) return fail(e.status, { message: e.say(words[locals.lang].no) });
			throw e;
		}
		redirect(303, '/house');
	}
};
