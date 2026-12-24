import { building } from '$app/env';
import { attachDatabasePool } from '@vercel/functions';
import { connectLite, connectPostgres, type Db } from './db.ts';

// Kept outside the module, so that saving a file in development doesn't open the same database twice.
const kept = globalThis as typeof globalThis & { rangkapDb?: Promise<Db> | undefined };

export function database(): Promise<Db> {
	if (building) throw new Error('The build doesn’t need a database');
	return (kept.rangkapDb ??= open().catch((e) => {
		kept.rangkapDb = undefined; // the next request tries again
		throw e;
	}));
}

async function open() {
	const url = process.env.DATABASE_URL;
	if (url) return connectPostgres(url, process.env.VERCEL ? attachDatabasePool : undefined);
	if (process.env.NODE_ENV === 'production') throw new Error('Set DATABASE_URL to a PostgreSQL database.');
	return connectLite('data/dev');
}
