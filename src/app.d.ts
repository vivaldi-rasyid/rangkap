import type { Lang } from '#lib/lang.ts';
import type { Db } from '#lib/server/db.ts';
import type { Actor } from '#lib/server/session.ts';

declare global {
	namespace App {
		interface Locals {
			db: Db;
			token: string | null;
			actor: Actor | null;
			lang: Lang;
		}
		interface PageData {
			lang?: Lang;
		}
	}
}

export {};
