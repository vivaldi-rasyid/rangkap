import { fail, redirect } from '@sveltejs/kit';
import { parseAmount } from '../money.ts';
import type { Db } from './db.ts';
import type { LineInput } from './lines.ts';
import { words } from '../words/index.ts';
import { Problem } from './problem.ts';
import type { Actor } from './session.ts';

type Event = { request: Request; locals: App.Locals };

/** Every form in the house goes through here: who is asking, and what to say when it can't be done. */
export const act = (work: (c: { db: Db; actor: Actor; token: string; form: Form }) => Promise<unknown>) => async ({ request, locals }: Event) => {
	const { db, actor, token } = locals;
	if (!actor || !token) redirect(303, '/?ended');
	try {
		await work({ db, actor, token, form: new Form(await request.formData()) });
		return { ok: true };
	} catch (e) {
		if (e instanceof Problem) return fail(e.status, { message: e.say(words[locals.lang].no), field: e.field });
		throw e;
	}
};

export class Form {
	readonly data: FormData;
	constructor(data: FormData) { this.data = data; }
	text(name: string): string {
		const value = this.data.get(name);
		return typeof value === 'string' ? value : '';
	}
	number = (name: string) => (/^\d{1,13}$/.test(this.text(name).trim()) ? Number(this.text(name)) : NaN);
	amount(name: string): number | null {
		const text = this.text(name).trim();
		if (!text) return null;
		const amount = parseAmount(text);
		if (amount === null) throw new Problem((no) => no.amount, name);
		return amount;
	}
	line(): LineInput {
		const mode = this.text('mode') || 'even';
		const ids = this.data.getAll('share').filter((v) => typeof v === 'string');
		const value = (id: string) => mode === 'even' ? 1 : mode === 'parts' ? this.number(`value:${id}`) : (parseAmount(this.text(`value:${id}`)) ?? NaN);
		return {
			title: this.text('title'), category: this.text('category') || 'home', due: this.text('due') || null, repeats: this.text('repeats') || 'none', doer: this.text('doer') || null,
			cost: this.amount('cost'), mode, people: ids.map((id) => ({ id, value: value(id) })),
			done: this.text('done') ? { on: this.text('doneOn'), paidBy: this.text('paidBy') || null } : null
		};
	}
}
