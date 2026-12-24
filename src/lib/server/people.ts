import { isDay } from '../dates.ts';
import { isCategory } from '../categories.ts';
import { MAX_AMOUNT } from '../money.ts';
import { MAX_PEOPLE } from '../split.ts';
import { balancesOf, houseDay } from './book.ts';
import type { Db } from './db.ts';
import { inHouse } from './lines.ts';
import { Problem } from './problem.ts';
import type { Actor } from './session.ts';

const MAX_POCKET = 500;

/** Private money, in or out. Always written to whoever is asking: there is no way to name someone else. */
export const addPocket = (db: Db, actor: Actor, input: { title: string; category: string; amount: number | null; way: string; on: string }, now = new Date()) =>
	inHouse(db, actor, async (sql) => {
		const title = input.title.trim();
		if (!title || title.length > 80) throw new Problem((no) => no.pocketTitle, 'title');
		if (input.amount === null || input.amount < 1 || input.amount > MAX_AMOUNT) throw new Problem((no) => no.pocketAmount, 'amount');
		if (input.way !== 'in' && input.way !== 'out') throw new Problem((no) => no.way, 'way');
		if (!isCategory(input.category)) throw new Problem((no) => no.kind, 'category');
		if (!isDay(input.on) || input.on > (await houseDay(sql, actor.houseId, now))) throw new Problem((no) => no.pocketDay, 'on');
		const [count] = await sql.query<{ n: number }>('select count(*)::int as n from pocket where member_id = $1', [actor.memberId]);
		if (count!.n >= MAX_POCKET) throw new Problem((no) => no.pocketFull);
		await sql.query('insert into pocket (house_id, member_id, title, category, amount, on_day) values ($1, $2, $3, $4, $5, $6)',
			[actor.houseId, actor.memberId, title, input.category, input.way === 'in' ? input.amount : -input.amount, input.on]);
	});

export const removePocket = async (db: Db, actor: Actor, id: string) => {
	const rows = await db.query('delete from pocket where id::text = $1 and member_id = $2 and house_id = $3 returning id', [id, actor.memberId, actor.houseId]);
	if (!rows.length) throw new Problem((no) => no.pocketGone, undefined, 404);
};

export const setPayday = async (db: Db, actor: Actor, day: number) => {
	if (!Number.isInteger(day) || day < 1 || day > 31) throw new Problem((no) => no.payday, 'payday');
	await db.query('update member set payday = $1 where id = $2 and house_id = $3', [day, actor.memberId, actor.houseId]);
};

export const addPerson = (db: Db, actor: Actor, wanted: string) =>
	inHouse(db, actor, async (sql) => {
		const name = wanted.trim().replace(/\s+/g, ' ');
		if (!name || name.length > 30) throw new Problem((no) => no.name, 'name');
		const people = await balancesOf(sql, actor.houseId);
		const inside = people.filter((p) => !p.left);
		if (inside.some((p) => p.name.toLowerCase() === name.toLowerCase())) throw new Problem((no) => no.sameName(name), 'name');
		if (inside.length >= MAX_PEOPLE) throw new Problem((no) => no.room(MAX_PEOPLE), 'name');
		if (people.length >= 40) throw new Problem((no) => no.tooMany, 'name');
		await sql.query('insert into member (house_id, position, name) values ($1, $2, $3)', [actor.houseId, people.length, name]);
	});

/** Someone moves out. Their past lines stay, so nobody else's sums change. */
export const removePerson = (db: Db, actor: Actor, id: string, now = new Date()) =>
	inHouse(db, actor, async (sql) => {
		const person = (await balancesOf(sql, actor.houseId)).find((p) => p.id === id && !p.left);
		if (!person) throw new Problem((no) => no.stranger, undefined, 404);
		if (person.id === actor.memberId) throw new Problem((no) => no.yourself);
		if (person.balance < 0) throw new Problem((no) => no.owes(person.name, -person.balance));
		if (person.balance > 0) throw new Problem((no) => no.gets(person.name, person.balance));
		const [open] = await sql.query<{ n: number }>(
			`select count(*)::int as n from line l where l.house_id = $1 and l.done_on is null and l.estimate is not null
			and exists (select 1 from share s where s.line_id = l.id and s.member_id = $2)`, [actor.houseId, id]);
		if (open!.n) throw new Problem((no) => no.shares(person.name, open!.n));
		await sql.query('update line set doer = null, version = version + 1 where house_id = $1 and doer = $2 and done_on is null', [actor.houseId, id]);
		await sql.query('delete from share s using line l where l.id = s.line_id and l.house_id = $1 and s.member_id = $2 and l.done_on is null', [actor.houseId, id]);
		await sql.query('delete from session where house_id = $1 and member_id = $2', [actor.houseId, id]);
		await sql.query('update member set left_on = $2 where id = $1', [id, await houseDay(sql, actor.houseId, now)]);
	});
