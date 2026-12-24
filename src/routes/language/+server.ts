import { redirect } from '@sveltejs/kit';
import { isLang } from '#lib/lang.ts';
import { setLanguage } from '#lib/server/cookie.ts';
import { translateDemo } from '#lib/server/demo.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals, cookies, url }) => {
	const form = await request.formData(), lang = form.get('lang');
	if (isLang(lang)) {
		setLanguage(cookies, lang);
		if (locals.actor) await translateDemo(locals.db, locals.actor.houseId, lang);
	}
	// Only ever back to a page of this site, whatever the form says.
	const back = URL.parse(String(form.get('back') ?? '/'), url.origin);
	redirect(303, back?.origin === url.origin ? back.pathname.replace(/^\/+/, '/') + back.search : '/');
};
