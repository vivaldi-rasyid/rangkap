import { randomBytes } from 'node:crypto';
import { after } from 'node:test';
import { loadBook } from '../src/lib/server/book.ts';
import { connectLite, connectPostgres, type Db } from '../src/lib/server/db.ts';
import type { LineInput } from '../src/lib/server/lines.ts';
import type { Actor } from '../src/lib/server/session.ts';

/** One database for a test file. Set DATABASE_URL to use a real server, which is what makes the race tests mean something. */
export async function testDb(): Promise<Db> {
	const db = process.env.DATABASE_URL ? await connectPostgres(process.env.DATABASE_URL) : await connectLite();
	after(() => db.close());
	return db;
}

export const NOW = new Date('2026-12-24T05:00:00Z');
export const TODAY = '2026-12-24';

/** An empty house. The first person is the one asking unless a test says otherwise. */
export async function house(db: Db, ...names: string[]) {
	const [row] = await db.query<{ id: string }>(`insert into house (name, time_zone, expires_at) values ($1, 'Asia/Jakarta', now() + interval '1 hour') returning id`, [`Test ${randomBytes(4).toString('hex')}`]);
	const houseId = row!.id, who: Record<string, Actor> = {};
	for (const [position, name] of names.entries()) {
		const [m] = await db.query<{ id: string }>('insert into member (house_id, position, name) values ($1, $2, $3) returning id', [houseId, position, name]);
		who[name] = { houseId, memberId: m!.id };
	}
	const id = (name: string) => who[name]!.memberId;
	return {
		houseId, id, as: (name: string) => who[name]!,
		line: (over: Partial<LineInput> = {}): LineInput => ({
			title: 'Something', category: 'home', due: null, repeats: 'none', doer: null, cost: null, mode: 'even',
			people: names.map((name) => ({ id: id(name), value: 1 })), done: null, ...over
		}),
		book: (name: string, month?: string) => loadBook(db, who[name]!, month, NOW),
		balances: async () => Object.fromEntries((await loadBook(db, who[names[0]!]!, null, NOW)).people.map((p) => [p.name, p.balance]))
	};
}
