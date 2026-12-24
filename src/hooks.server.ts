import { isLang, pickLang } from '#lib/lang.ts';
import { words } from '#lib/words/index.ts';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { database } from '#lib/server/index.ts';
import { findActor } from '#lib/server/session.ts';
import { COOKIE, LANGUAGE } from '#lib/server/cookie.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(COOKIE) ?? null;
	event.locals.token = token;
	event.locals.actor = null;
	const chosen = event.cookies.get(LANGUAGE), lang = isLang(chosen) ? chosen : pickLang(event.request.headers.get('accept-language'));
	event.locals.lang = lang;
	// The first page works without a database, so a visitor always gets something to read.
	const needsDb = event.route.id?.startsWith('/house') || token !== null || (event.request.method === 'POST' && event.route.id !== '/language');
	if (needsDb) {
		event.locals.db = await database();
		event.locals.actor = token ? await findActor(event.locals.db, token) : null;
	}
	const response = await resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;
	console.error(JSON.stringify({ at: new Date().toISOString(), level: 'error', route: event.route.id, error: error instanceof Error ? error.stack : String(error) }));
	return { message: words[event.locals.lang ?? 'en'].lost.server };
};
