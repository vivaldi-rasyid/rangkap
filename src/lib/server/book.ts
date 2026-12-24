import { addMonths, dayIn, monthOf, nextPayday, type Repeat } from '../dates.ts';
import { settle, type SplitMode, type Transfer } from '../split.ts';
import type { Category } from '../categories.ts';
import type { Db, Sql } from './db.ts';
import type { Actor } from './session.ts';

export type Line = {
	id: string; no: number; kind: 'job' | 'payback'; title: string; category: Category;
	due: string | null; repeats: Repeat; doer: string | null;
	estimate: number | null; amount: number | null; paidBy: string | null; mode: SplitMode;
	doneOn: string | null; version: number; changedBy: string; changedAt: string;
	shares: { id: string; value: number; amount: number }[];
};
export type Person = { id: string; name: string; balance: number; left: boolean };
export type PocketEntry = { id: string; title: string; category: Category; amount: number; on: string };
export type Money = {
	cash: number; owes: number; coming: number; reserved: number; free: number;
	payday: number; until: string; spent: { category: Category; amount: number }[]; pocket: PocketEntry[];
};
export type Book = {
	house: string; expiresAt: string; nextNo: number; me: string; today: string; month: string; months: { older: string | null; newer: string | null };
	people: Person[]; open: Line[]; done: Line[]; transfers: Transfer[]; money: Money;
};

export const balancesOf = (sql: Sql, houseId: string) => sql.query<{ id: string; name: string; left: boolean; balance: number }>(
	`select m.id, m.name, m.left_on is not null as left,
		(coalesce((select sum(l.amount) from line l where l.house_id = m.house_id and l.paid_by = m.id), 0)
		- coalesce((select sum(s.amount) from share s join line l on l.id = s.line_id where s.house_id = m.house_id and s.member_id = m.id and l.amount is not null), 0))::bigint as balance
	from member m where m.house_id = $1 order by m.position`, [houseId]);

export const transfersOf = (people: { id: string; balance: number }[]) => settle(people.map((p) => ({ id: p.id, amount: p.balance })));

const LINE = `l.id, l.no, l.kind, l.title, l.category, l.due_on as due, l.repeats, l.doer, l.estimate, l.amount, l.paid_by as "paidBy",
	l.split_mode as mode, l.done_on as "doneOn", l.version, l.changed_by as "changedBy", l.changed_at::text as "changedAt",
	(select coalesce(json_agg(json_build_object('id', s.member_id, 'value', s.value, 'amount', s.amount) order by m.position), '[]')
		from share s join member m on m.id = s.member_id where s.line_id = l.id) as shares`;

export const houseDay = async (sql: Sql, houseId: string, now = new Date()) => {
	const [house] = await sql.query<{ timeZone: string }>('select time_zone as "timeZone" from house where id = $1', [houseId]);
	return dayIn(house!.timeZone, now);
};

/** Everything on the open pad, for one person and one month, read at one moment. */
export const loadBook = (db: Db, actor: Actor, wantedMonth?: string | null, now = new Date()): Promise<Book> =>
	db.tx(async (sql) => {
		const [house] = await sql.query<{ name: string; timeZone: string; expiresAt: Date; nextNo: number }>('select name, time_zone as "timeZone", expires_at as "expiresAt", next_no as "nextNo" from house where id = $1', [actor.houseId]);
		const today = dayIn(house!.timeZone, now);
		const thisMonth = monthOf(today);
		const month = wantedMonth && /^20\d\d-(0[1-9]|1[0-2])$/.test(wantedMonth) && wantedMonth <= thisMonth ? wantedMonth : thisMonth;
		const from = `${month}-01`, to = `${addMonths(month, 1)}-01`;

		const people = await balancesOf(sql, actor.houseId);
		const open = await sql.query<Line>(`select ${LINE} from line l where l.house_id = $1 and l.done_on is null order by l.due_on nulls last, l.no`, [actor.houseId]);
		const done = await sql.query<Line>(`select ${LINE} from line l where l.house_id = $1 and l.done_on >= $2 and l.done_on < $3 order by l.done_on desc, l.no desc`, [actor.houseId, from, to]);
		const [edge] = await sql.query<{ first: string | null }>('select min(done_on) as first from line where house_id = $1', [actor.houseId]);
		const [mine] = await sql.query<{ payday: number; cash: number }>(
			`select m.payday, (
				coalesce((select sum(p.amount) from pocket p where p.member_id = m.id), 0)
				- coalesce((select sum(l.amount) from line l where l.house_id = m.house_id and l.paid_by = m.id), 0)
				+ coalesce((select sum(s.amount) from share s join line l on l.id = s.line_id where s.house_id = m.house_id and s.member_id = m.id and l.kind = 'payback'), 0)
			)::bigint as cash from member m where m.id = $1 and m.house_id = $2`, [actor.memberId, actor.houseId]);
		const pocket = await sql.query<PocketEntry>(
			'select id, title, category, amount, on_day as on from pocket where member_id = $1 and house_id = $2 and on_day >= $3 and on_day < $4 order by on_day desc, id', [actor.memberId, actor.houseId, from, to]);
		const spent = await sql.query<{ category: Category; amount: number }>(
			`select category, sum(amount)::bigint as amount from (
				select l.category, s.amount from share s join line l on l.id = s.line_id
					where s.house_id = $2 and s.member_id = $1 and l.kind = 'job' and l.amount is not null and l.done_on >= $3 and l.done_on < $4
				union all
				select category, -amount from pocket where member_id = $1 and house_id = $2 and amount < 0 and on_day >= $3 and on_day < $4
			) x group by category having sum(amount) > 0 order by 2 desc, 1`, [actor.memberId, actor.houseId, from, to]);

		const { cash, payday } = mine!;
		const balance = people.find((p) => p.id === actor.memberId)!.balance;
		const until = nextPayday(today, payday);
		const reserved = open.filter((l) => !l.due || l.due <= until).reduce((sum, l) => sum + (l.shares.find((s) => s.id === actor.memberId)?.amount ?? 0), 0);
		const owes = Math.max(0, -balance);
		return {
			house: house!.name, expiresAt: house!.expiresAt.toISOString(), nextNo: house!.nextNo, me: actor.memberId, today, month,
			months: { older: edge!.first && monthOf(edge!.first) < month ? addMonths(month, -1) : null, newer: month < thisMonth ? addMonths(month, 1) : null },
			people, open, done, transfers: transfersOf(people),
			// Money others still owe you is not free to spend until it arrives.
			money: { cash, owes, coming: Math.max(0, balance), reserved, free: cash - owes - reserved, payday, until, spent, pocket }
		};
	}, 'snapshot');
