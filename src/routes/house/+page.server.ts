import { redirect } from '@sveltejs/kit';
import { act } from '#lib/server/act.ts';
import { loadBook } from '#lib/server/book.ts';
import { clearSession } from '#lib/server/cookie.ts';
import * as lines from '#lib/server/lines.ts';
import * as people from '#lib/server/people.ts';
import { endSession, viewAs } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.actor) redirect(303, '/');
	return { book: await loadBook(locals.db, locals.actor, url.searchParams.get('month')) };
};

export const actions: Actions = {
	save: act(({ db, actor, form }) => lines.saveLine(db, actor, form.text('id') || null, form.number('version'), form.line())),
	tick: act(({ db, actor, form }) => lines.tick(db, actor, form.text('id'), form.number('version'))),
	untick: act(({ db, actor, form }) => lines.untick(db, actor, form.text('id'), form.number('version'))),
	remove: act(({ db, actor, form }) => lines.removeLine(db, actor, form.text('id'), form.number('version'))),
	payback: act(({ db, actor, form }) => lines.payBack(db, actor, form.text('from'), form.text('to'), form.number('amount'))),
	pocket: act(({ db, actor, form }) => people.addPocket(db, actor, { title: form.text('title'), category: form.text('category'), amount: form.amount('amount'), way: form.text('way'), on: form.text('on') })),
	unpocket: act(({ db, actor, form }) => people.removePocket(db, actor, form.text('id'))),
	payday: act(({ db, actor, form }) => people.setPayday(db, actor, form.number('payday'))),
	as: act(({ db, actor, token, form }) => viewAs(db, token, actor, form.text('person'))),
	leave: async ({ locals, cookies }) => {
		if (locals.token) await endSession(locals.db, locals.token);
		clearSession(cookies);
		redirect(303, '/');
	}
};
