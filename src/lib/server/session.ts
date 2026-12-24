import { createHash, randomBytes } from 'node:crypto';
import type { Db } from './db.ts';
import { Problem } from './problem.ts';

/** Who is asking. Every query that follows is limited to this house. */
export type Actor = { houseId: string; memberId: string };

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function startSession(db: Db, actor: Actor): Promise<string> {
	const token = randomBytes(32).toString('base64url');
	await db.query('insert into session (token_hash, house_id, member_id) values ($1, $2, $3)', [hash(token), actor.houseId, actor.memberId]);
	return token;
}

export async function findActor(db: Db, token: string): Promise<Actor | null> {
	const [row] = await db.query<Actor>(
		`select s.house_id as "houseId", s.member_id as "memberId" from session s join house h on h.id = s.house_id
		where s.token_hash = $1 and h.expires_at > now()`, [hash(token)]);
	return row ?? null;
}

/** Demo only: look at the same house as someone else who lives there. */
export async function viewAs(db: Db, token: string, actor: Actor, memberId: string) {
	const rows = await db.query(
		`update session set member_id = m.id from member m
		where token_hash = $1 and m.house_id = $2 and m.id::text = $3 and m.left_on is null returning m.id`, [hash(token), actor.houseId, memberId]);
	if (!rows.length) throw new Problem('That person doesn’t live here.', undefined, 404);
}

export const endSession = (db: Db, token: string) => db.query('delete from session where token_hash = $1', [hash(token)]);
