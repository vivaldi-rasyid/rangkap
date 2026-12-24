import { redirect } from '@sveltejs/kit';
import { act } from '#lib/server/act.ts';
import { loadBook } from '#lib/server/book.ts';
import * as people from '#lib/server/people.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.actor) redirect(303, '/');
	return { book: await loadBook(locals.db, locals.actor) };
};

export const actions: Actions = {
	add: act(({ db, actor, form }) => people.addPerson(db, actor, form.text('name'))),
	remove: act(({ db, actor, form }) => people.removePerson(db, actor, form.text('id')))
};
