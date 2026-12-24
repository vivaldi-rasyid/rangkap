import { isDay, nextDue, type Repeat } from '../dates.ts';
import { MAX_AMOUNT } from '../money.ts';
import { MAX_PEOPLE, MAX_WEIGHT, sharesFor, type SplitMode } from '../split.ts';
import { isCategory, type Category } from '../categories.ts';
import { balancesOf, houseDay, transfersOf } from './book.ts';
import type { Db, Sql } from './db.ts';
import { Problem } from './problem.ts';
import type { Actor } from './session.ts';

const MAX_LINES = 1000;

export type LineInput = {
	title: string; category: string; due: string | null; repeats: string; doer: string | null;
	/** The real price once it is done, and the expected one before that. */
	cost: number | null; mode: string; people: { id: string; value: number }[];
	done: { on: string; paidBy: string | null } | null;
};

type Stored = {
	id: string; no: number; kind: 'job' | 'payback'; title: string; category: Category; due: string | null; repeats: Repeat; repeatDay: number | null;
	doer: string | null; mode: SplitMode; estimate: number | null; amount: number | null; doneOn: string | null; version: number; changedBy: string;
};

/** Writes to one house happen one after the other. Two people ticking at once can't both win. */
export const inHouse = <T>(db: Db, actor: Actor, work: (sql: Sql) => Promise<T>) =>
	db.tx(async (sql) => {
		await sql.query('select 1 from house where id = $1 for update', [actor.houseId]);
		return work(sql);
	});

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

async function find(sql: Sql, actor: Actor, id: string, version: number): Promise<Stored> {
	const [line] = uuid.test(id) ? await sql.query<Stored>(
		`select id, no, kind, title, category, due_on as due, repeats, repeat_day as "repeatDay", doer, split_mode as mode, estimate, amount,
			done_on as "doneOn", version, changed_by as "changedBy" from line where house_id = $1 and id = $2`, [actor.houseId, id]) : [];
	if (!line) throw new Problem('That line isn’t on the list any more.', undefined, 404);
	if (line.version !== version) throw new Problem('Someone changed this line while you had it open. Close it and look again.', undefined, 409);
	return line;
}

async function residents(sql: Sql, actor: Actor) {
	const rows = await sql.query<{ id: string }>('select id from member where house_id = $1 and left_on is null order by position', [actor.houseId]);
	return rows.map((r) => r.id);
}

async function takeNumber(sql: Sql, actor: Actor): Promise<number> {
	const [row] = await sql.query<{ no: number }>('update house set next_no = next_no + 1 where id = $1 and next_no <= $2 returning next_no - 1 as no', [actor.houseId, MAX_LINES]);
	if (!row) throw new Problem('This pad is full. The demo stops at 1,000 lines.');
	return row.no;
}

function check(input: LineInput, today: string, inside: string[], before: string[]) {
	const title = input.title.trim().replace(/\s+/g, ' ');
	if (!title) throw new Problem('Write what needs doing.', 'title');
	if (title.length > 80) throw new Problem('Keep it under 80 characters.', 'title');
	if (!isCategory(input.category)) throw new Problem('Pick a kind of cost from the list.', 'category');
	if (input.due && !isDay(input.due)) throw new Problem('That date doesn’t exist.', 'due');
	const repeats = input.repeats as Repeat;
	if (!['none', 'weekly', 'monthly'].includes(repeats)) throw new Problem('Pick how often it repeats.', 'repeats');
	if (repeats !== 'none' && !input.due) throw new Problem('A line that repeats needs a first date.', 'due');
	// Someone who has moved out can stay on a line they were already on, but can't be added to one.
	const allowed = new Set([...inside, ...before]);
	if (input.doer && !allowed.has(input.doer)) throw new Problem('Pick someone who lives here.', 'doer');
	const mode = input.mode as SplitMode;
	if (!['even', 'parts', 'exact'].includes(mode)) throw new Problem('Pick a way to split it.', 'mode');
	if (input.cost !== null && !(Number.isSafeInteger(input.cost) && input.cost > 0 && input.cost <= MAX_AMOUNT)) throw new Problem('Write the cost as a whole amount, such as 286,000.', 'cost');

	const ids = input.people.map((p) => p.id);
	if (new Set(ids).size !== ids.length || ids.some((id) => !allowed.has(id)) || ids.length > MAX_PEOPLE) throw new Problem('Pick people who live here.', 'people');
	if (!ids.length) throw new Problem('Pick at least one person to share it with.', 'people');
	const most = mode === 'parts' ? MAX_WEIGHT : MAX_AMOUNT;
	const people = input.people.map((p) => ({ id: p.id, value: mode === 'even' ? 1 : p.value }));
	if (input.cost !== null && people.some((p) => !Number.isSafeInteger(p.value) || p.value < 1 || p.value > most)) {
		throw new Problem(mode === 'parts' ? 'Parts are whole numbers from 1 to 99.' : 'Give everyone who shares it an amount, or untick them.', 'people');
	}
	if (input.done) {
		if (!isDay(input.done.on)) throw new Problem('That date doesn’t exist.', 'doneOn');
		if (input.done.on > today) throw new Problem('That day hasn’t come yet.', 'doneOn');
		if (input.cost !== null && !(input.done.paidBy && allowed.has(input.done.paidBy))) throw new Problem('Pick who paid.', 'paidBy');
	}
	return { title, category: input.category as Category, due: input.due, repeats, doer: input.doer, cost: input.cost, mode: input.cost === null ? 'even' as const : mode, people };
}

/** Works out the shares and writes them. `cost` null keeps the people but gives everyone zero. */
async function writeShares(sql: Sql, actor: Actor, line: { id: string; no: number }, mode: SplitMode, cost: number | null, people: { id: string; value: number }[]) {
	const shares = sharesFor(mode, cost ?? 0, people, line.no);
	if (cost !== null && !shares) throw new Problem('The amounts don’t add up to the total.', 'people');
	await sql.query('delete from share where line_id = $1', [line.id]);
	await sql.query(
		`insert into share (line_id, house_id, member_id, value, amount)
		select $1, $2, x.id, x.value, x.amount from jsonb_to_recordset($3::jsonb) as x(id uuid, value bigint, amount bigint)`,
		[line.id, actor.houseId, JSON.stringify(people.map((p) => ({ id: p.id, value: Math.max(1, p.value), amount: cost === null ? 0 : shares!.find((s) => s.id === p.id)!.amount })))]);
}

/** Writes a new line, or changes one. With `done`, it is ticked in the same step. */
export const saveLine = (db: Db, actor: Actor, id: string | null, version: number, input: LineInput, now = new Date()) =>
	inHouse(db, actor, async (sql) => {
		const today = await houseDay(sql, actor.houseId, now);
		const old = id === null ? null : await find(sql, actor, id, version);
		if (old?.kind === 'payback') throw new Problem('A payback can only be undone.');
		if (old?.doneOn && !input.done) throw new Problem('This line is already ticked.', undefined, 409);
		const before = old ? (await sql.query<{ id: string }>('select member_id as id from share where line_id = $1 union select doer from line where id = $1 and doer is not null union select paid_by from line where id = $1 and paid_by is not null', [old.id])).map((r) => r.id) : [];
		const c = check(input, today, await residents(sql, actor), before);
		const anchor = c.repeats === 'none' ? null : old?.due === c.due && old?.repeatDay ? old.repeatDay : Number(c.due!.slice(8));
		const values = [c.title, c.category, c.due, c.repeats, anchor, c.doer, c.mode,
			input.done ? null : c.cost, input.done ? c.cost : null, input.done && c.cost !== null ? input.done.paidBy : null,
			input.done?.on ?? null, input.done ? actor.memberId : null, actor.memberId, actor.houseId];

		let line: { id: string; no: number };
		if (old) {
			await sql.query(
				`update line set title = $1, category = $2, due_on = $3, repeats = $4, repeat_day = $5, doer = $6, split_mode = $7, estimate = $8, amount = $9,
					paid_by = $10, done_on = $11, done_by = coalesce(done_by, $12), changed_by = $13, changed_at = now(), version = version + 1
				where house_id = $14 and id = $15`, [...values, old.id]);
			line = old;
		} else {
			const no = await takeNumber(sql, actor);
			const [row] = await sql.query<{ id: string }>(
				`insert into line (title, category, due_on, repeats, repeat_day, doer, split_mode, estimate, amount, paid_by, done_on, done_by, changed_by, house_id, no)
				values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) returning id`, [...values, no]);
			line = { id: row!.id, no };
		}
		await writeShares(sql, actor, line, c.mode, c.cost, c.people);
		if (input.done && !old?.doneOn) await writeNext(sql, actor, line.id, { ...c, anchor }, today);
		return line.id;
	});

/** Ticks a line that costs nothing. One with a price needs saveLine, because someone has to say what it really cost. */
export const tick = (db: Db, actor: Actor, id: string, version: number, now = new Date()) =>
	inHouse(db, actor, async (sql) => {
		const line = await find(sql, actor, id, version);
		if (line.doneOn) return;
		if (line.estimate !== null) throw new Problem('Say what it cost first.', 'cost');
		const today = await houseDay(sql, actor.houseId, now);
		await sql.query('update line set done_on = $2, done_by = $3, changed_by = $3, changed_at = now(), version = version + 1 where id = $1', [line.id, today, actor.memberId]);
		const people = await sql.query<{ id: string; value: number }>('select member_id as id, value from share where line_id = $1', [line.id]);
		await writeNext(sql, actor, line.id, { ...line, cost: null, anchor: line.repeatDay, people }, today);
	});

/** A repeating line comes back. A chore done late skips the weeks it missed, but a bill never skips a month. */
async function writeNext(sql: Sql, actor: Actor, from: string, line: {
	title: string; category: Category; due: string | null; repeats: Repeat; anchor: number | null; doer: string | null; mode: SplitMode; cost: number | null; people: { id: string; value: number }[];
}, today: string) {
	if (line.repeats === 'none') return;
	let due = nextDue(line.due!, line.repeats, line.anchor!)!;
	while (line.cost === null && due < today) due = nextDue(due, line.repeats, line.anchor!)!;
	const inside = await residents(sql, actor);
	const staying = line.people.filter((p) => inside.includes(p.id));
	const people = staying.length || line.cost !== null ? staying : inside.map((id) => ({ id, value: 1 }));
	// If someone moved out, exact amounts no longer add up, so the next one starts again from an even split.
	const mode = line.mode === 'exact' && people.length < line.people.length ? 'even' : line.mode;
	if (!people.length) return;
	const no = await takeNumber(sql, actor);
	const [row] = await sql.query<{ id: string }>(
		`insert into line (house_id, no, title, category, due_on, repeats, repeat_day, doer, split_mode, estimate, follows, changed_by)
		values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
		[actor.houseId, no, line.title, line.category, due, line.repeats, line.anchor, line.doer && inside.includes(line.doer) ? line.doer : null, mode, line.cost, from, actor.memberId]);
	await writeShares(sql, actor, { id: row!.id, no }, mode, line.cost, people);
}

/** Takes the tick back. What it cost becomes the estimate again, and the next one in a series goes if nobody touched it. */
export const untick = (db: Db, actor: Actor, id: string, version: number) =>
	inHouse(db, actor, async (sql) => {
		const line = await find(sql, actor, id, version);
		if (!line.doneOn) return;
		if (line.kind === 'payback') {
			await mustBePartOf(sql, actor, line.id);
			await sql.query('delete from line where id = $1', [line.id]);
			return;
		}
		await sql.query('delete from line where follows = $1 and house_id = $2 and done_on is null and version = 1', [line.id, actor.houseId]);
		await sql.query(
			`update line set done_on = null, done_by = null, estimate = amount, amount = null, paid_by = null, changed_by = $2, changed_at = now(), version = version + 1 where id = $1`,
			[line.id, actor.memberId]);
	});

export const removeLine = (db: Db, actor: Actor, id: string, version: number) =>
	inHouse(db, actor, async (sql) => {
		const line = await find(sql, actor, id, version);
		if (line.kind === 'payback') await mustBePartOf(sql, actor, line.id);
		await sql.query('delete from line where id = $1', [line.id]);
	});

async function mustBePartOf(sql: Sql, actor: Actor, id: string) {
	const [part] = await sql.query('select 1 from line l join share s on s.line_id = l.id where l.id = $1 and $2 in (l.paid_by, s.member_id)', [id, actor.memberId]);
	if (!part) throw new Problem('Only the two people involved can undo this payback.', undefined, 403);
}

/** Records that one person paid another back. It has to match what is owed right now, so a double tap counts once. */
export const payBack = (db: Db, actor: Actor, from: string, to: string, amount: number, now = new Date()) =>
	inHouse(db, actor, async (sql) => {
		if (actor.memberId !== from && actor.memberId !== to) throw new Problem('Only the two people involved can tick this.', undefined, 403);
		const people = await balancesOf(sql, actor.houseId);
		const owed = transfersOf(people).find((t) => t.from === from && t.to === to && t.amount === amount);
		if (!owed) throw new Problem('What is owed has changed since you opened this page. Check the new amount.', undefined, 409);
		const today = await houseDay(sql, actor.houseId, now);
		const no = await takeNumber(sql, actor);
		const name = (id: string) => people.find((p) => p.id === id)!.name;
		const [row] = await sql.query<{ id: string }>(
			`insert into line (house_id, no, kind, title, category, amount, paid_by, done_on, done_by, changed_by)
			values ($1, $2, 'payback', $3, 'other', $4, $5, $6, $7, $7) returning id`,
			[actor.houseId, no, `${name(from)} paid ${name(to)} back`, amount, from, today, actor.memberId]);
		await sql.query('insert into share (line_id, house_id, member_id, value, amount) values ($1, $2, $3, 1, $4)', [row!.id, actor.houseId, to, amount]);
	});
