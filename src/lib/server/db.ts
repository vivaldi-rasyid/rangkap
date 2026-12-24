import { mkdirSync } from 'node:fs';
import pg from 'pg';
import { steps } from './schema.ts';

export type Sql = { query: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]> };
export type Db = Sql & {
	/** Runs everything or nothing. A 'snapshot' reads all its rows as they were at one moment. */
	tx: <T>(work: (sql: Sql) => Promise<T>, kind?: 'write' | 'snapshot') => Promise<T>;
	close: () => Promise<void>;
};

const INT8 = 20, DATE = 1082;
const SNAPSHOT = 'set transaction isolation level repeatable read read only';

/** A real PostgreSQL server. Amounts stay far below 2^53, so bigint columns can be ordinary numbers. */
export async function connectPostgres(url: string, onPool?: (pool: pg.Pool) => void): Promise<Db> {
	const types = { getTypeParser: (oid: number, format?: 'text') => (oid === INT8 ? Number : oid === DATE ? (v: string) => v : pg.types.getTypeParser(oid, format)) };
	const pool = new pg.Pool({ connectionString: url, max: 5, types: types as pg.CustomTypesConfig });
	pool.on('error', () => {}); // an idle connection was cut; the pool opens a new one when needed
	onPool?.(pool);
	const wrap = (client: pg.Pool | pg.PoolClient): Sql => ({ query: async (text, params) => (await client.query(text, params)).rows });
	return prepare({
		...wrap(pool),
		async tx(work, kind) {
			const client = await pool.connect();
			try {
				await client.query('begin');
				if (kind === 'snapshot') await client.query(SNAPSHOT);
				const result = await work(wrap(client));
				await client.query('commit');
				return result;
			} catch (e) {
				await client.query('rollback').catch(() => {});
				throw e;
			} finally {
				client.release();
			}
		},
		close: () => pool.end()
	});
}

/** PostgreSQL compiled to WebAssembly, inside this process. For development and quick tests: nothing to install. */
export async function connectLite(folder?: string): Promise<Db> {
	const name = '@electric-sql/pglite'; // in a variable, so the production build doesn't pack it
	const { PGlite } = (await import(/* @vite-ignore */ name)) as typeof import('@electric-sql/pglite');
	if (folder) mkdirSync(folder, { recursive: true });
	const lite = await PGlite.create(folder, { parsers: { [INT8]: Number, [DATE]: (v: string) => v } });
	type Client = { query: <T>(text: string, params?: unknown[]) => Promise<{ rows: T[] }> };
	const wrap = (client: Client): Sql => ({ query: async <T>(text: string, params?: unknown[]) => (await client.query<T>(text, params)).rows });
	return prepare({
		...wrap(lite as Client),
		tx: (work, kind) =>
			lite.transaction(async (t) => {
				if (kind === 'snapshot') await t.query(SNAPSHOT);
				return work(wrap(t as Client));
			}) as ReturnType<typeof work>,
		close: () => lite.close()
	});
}

async function prepare(db: Db): Promise<Db> {
	await db.query('create table if not exists schema_step (n int primary key)').catch((e: { code?: string }) => {
		if (e.code !== '23505' && e.code !== '42P07') throw e; // two servers starting at the same moment
	});
	await db.tx(async (sql) => {
		await sql.query('lock table schema_step in exclusive mode');
		const [{ done } = { done: 0 }] = await sql.query<{ done: number }>('select count(*)::int as done from schema_step');
		for (let n = done; n < steps.length; n++) {
			for (const statement of statements(steps[n]!)) await sql.query(statement);
			await sql.query('insert into schema_step values ($1)', [n]);
		}
	});
	return db;
}

/** One statement at a time. Splits on a semicolon at the end of a line, except inside a $$ body. */
function statements(text: string): string[] {
	const out: string[] = [];
	let current = '', inBody = false;
	for (const line of text.split('\n')) {
		if (line.trim().startsWith('--')) continue;
		current += line + '\n';
		if ((line.split('$$').length - 1) % 2) inBody = !inBody;
		if (!inBody && line.trimEnd().endsWith(';')) { out.push(current); current = ''; }
	}
	if (current.trim()) out.push(current);
	return out;
}
