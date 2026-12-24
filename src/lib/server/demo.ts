import { createHash, randomUUID } from 'node:crypto';
import type { Lang } from '../lang.ts';
import { addDays, addMonths, dayIn, dayInMonth, monthOf, type Repeat } from '../dates.ts';
import { sharesFor, type SplitMode } from '../split.ts';
import type { Category } from '../categories.ts';
import type { Db } from './db.ts';
import { Problem } from './problem.ts';
import type { Actor } from './session.ts';

const LIFETIME_HOURS = 24;
const VISITS_PER_HOUR = 20;
const TIME_ZONE = 'Asia/Jakarta';

/** The words of the demo in Indonesian. */
export const indonesian: Record<string, string> = {
	'Rumah Nangka': 'Kos Nangka',
	'Rent': 'Bayar kos',
	'Rice, 10 kg': 'Beras 10 kg',
	'Electricity': 'Token listrik',
	'Unclog the kitchen sink': 'Benerin wastafel mampet',
	'Drinking water, 3 gallons': 'Galon, 3 buah',
	'Birthday cake for Oka': 'Kue ulang tahun Oka',
	'Rice and eggs': 'Beras dan telur',
	'Take the bins out': 'Buang sampah',
	'Noodles, everyone ordered something else': 'Mi ayam, pesanannya beda-beda',
	'Light bulbs for the hallway': 'Lampu lorong',
	'Clean the bathroom': 'Bersihin kamar mandi',
	'Drinking water, 2 gallons': 'Galon, 2 buah',
	'Return the ladder to the neighbours': 'Balikin tangga ke tetangga',
	'Rice cooker, the old one sparks': 'Rice cooker, yang lama korslet',
	'Refill the gas': 'Isi gas',
	'Internet': 'Wifi',
	'Fix the dripping tap': 'Benerin keran netes',
	'Left from last month': 'Sisa bulan lalu',
	'Salary': 'Gaji',
	'Train pass': 'Kartu KRL',
	'Running shoes': 'Sepatu lari',
	'Present for Mum': 'Kado buat Ibu',
	'Cinema': 'Nonton',
	'Lunch at work': 'Makan siang di kantor',
	'Guitar strings': 'Senar gitar',
	'Dentist': 'Dokter gigi',
	'Fuel': 'Bensin'
};

/** Everything here is invented: the house, the people, the prices and the plumbing. */
export function buildDemo(now = new Date()) {
	const houseId = randomUUID(), today = dayIn(TIME_ZONE, now), ago = (n: number) => addDays(today, -n);
	const names = ['Wira', 'Dimas', 'Sari', 'Oka'] as const;
	type Name = (typeof names)[number];
	const ids = Object.fromEntries(names.map((n) => [n, randomUUID()])) as Record<Name, string>;
	const members = names.map((name, position) => ({ id: ids[name], position, name, payday: name === 'Oka' ? 25 : 28 }));

	const lines: Record<string, unknown>[] = [], shares: Record<string, unknown>[] = [];
	type Extra = {
		cost?: number; category?: Category; doer?: Name; by?: Name; repeats?: Repeat; mode?: SplitMode;
		people?: Partial<Record<Name, number>>; payback?: Name;
	};
	const everyone = { Wira: 1, Dimas: 1, Sari: 1, Oka: 1 };
	const write = (title: string, days: { due?: string; done?: string }, x: Extra = {}) => {
		const id = randomUUID(), no = lines.length + 1, mode = x.mode ?? 'even', people = x.payback ? { [x.payback]: 1 } : (x.people ?? everyone);
		const who = Object.entries(people).map(([name, value]) => ({ id: ids[name as Name], value: value! }));
		const by = x.by ?? x.doer ?? 'Wira', repeats = x.repeats ?? 'none';
		lines.push({
			id, no, title, kind: x.payback ? 'payback' : 'job', category: x.category ?? 'home', due_on: days.due ?? null,
			repeats, repeat_day: repeats === 'none' ? null : Number(days.due!.slice(8)), doer: x.doer ? ids[x.doer] : null, split_mode: mode,
			estimate: days.done ? null : (x.cost ?? null), amount: days.done ? (x.cost ?? null) : null,
			paid_by: days.done && x.cost ? ids[by] : null, done_on: days.done ?? null, done_by: days.done ? ids[by] : null, changed_by: ids[by]
		});
		for (const s of sharesFor(mode, x.cost ?? 0, who, no)!) shares.push({ line_id: id, member_id: s.id, value: who.find((w) => w.id === s.id)!.value, amount: s.amount });
	};

	const thisMonth = monthOf(today), rentDay = (n: number) => dayInMonth(addMonths(thisMonth, n), 1);
	// Rooms differ in size, so rent goes by parts.
	const rent: Extra = { cost: 5_200_000, category: 'home', by: 'Sari', repeats: 'monthly', mode: 'parts', people: { Wira: 3, Dimas: 2, Sari: 3, Oka: 2 } };
	const done: [string, string, Extra][] = [
		[rentDay(-1), 'Rent', rent],
		[ago(38), 'Rice, 10 kg', { cost: 148_500, category: 'food', by: 'Dimas' }],
		[ago(36), 'Electricity', { cost: 412_300, category: 'bills', by: 'Oka' }],
		[ago(34), 'Dimas paid Sari back', { cost: 1_000_000, category: 'other', by: 'Dimas', payback: 'Sari' }],
		[ago(34), 'Oka paid Sari back', { cost: 700_000, category: 'other', by: 'Oka', payback: 'Sari' }],
		[ago(33), 'Wira paid Sari back', { cost: 1_450_000, category: 'other', by: 'Wira', payback: 'Sari' }],
		[rentDay(0), 'Rent', rent],
		[ago(20), 'Unclog the kitchen sink', { doer: 'Dimas' }],
		[ago(17), 'Electricity', { cost: 437_250, category: 'bills', by: 'Oka' }],
		[ago(15), 'Drinking water, 3 gallons', { cost: 63_000, category: 'food', by: 'Dimas' }],
		[ago(12), 'Birthday cake for Oka', { cost: 235_000, category: 'fun', by: 'Wira', people: { Wira: 1, Dimas: 1, Sari: 1 } }],
		[ago(11), 'Dimas paid Sari back', { cost: 900_000, category: 'other', by: 'Dimas', payback: 'Sari' }],
		[ago(11), 'Oka paid Sari back', { cost: 560_000, category: 'other', by: 'Oka', payback: 'Sari' }],
		[ago(10), 'Wira paid Sari back', { cost: 1_500_000, category: 'other', by: 'Wira', payback: 'Sari' }],
		[ago(8), 'Rice and eggs', { cost: 212_400, category: 'food', by: 'Sari' }],
		[ago(6), 'Take the bins out', { doer: 'Dimas' }],
		[ago(5), 'Noodles, everyone ordered something else', { cost: 176_500, category: 'food', by: 'Oka', mode: 'exact', people: { Wira: 48_000, Dimas: 52_500, Sari: 34_000, Oka: 42_000 } }],
		[ago(3), 'Light bulbs for the hallway', { cost: 57_000, by: 'Wira' }],
		[ago(1), 'Clean the bathroom', { doer: 'Oka' }],
		[ago(0), 'Drinking water, 2 gallons', { cost: 42_000, category: 'food', by: 'Dimas' }]
	];
	for (const [day, title, x] of done.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) write(title, { done: day, due: x.repeats ? day : undefined }, x);
	// Rent has its next line below, so the finished ones no longer repeat by themselves.
	for (const l of lines) Object.assign(l, { repeats: 'none', repeat_day: null });

	write('Return the ladder to the neighbours', { due: ago(2) }, { doer: 'Sari' });
	write('Take the bins out', { due: today }, { doer: 'Dimas', repeats: 'weekly' });
	write('Rice cooker, the old one sparks', { due: addDays(today, 1) }, { cost: 300_000, doer: 'Wira', people: { Wira: 1, Dimas: 1, Sari: 1 } });
	write('Refill the gas', { due: addDays(today, 2) }, { cost: 22_000, category: 'bills' });
	write('Internet', { due: addDays(today, 4) }, { cost: 385_000, category: 'bills', doer: 'Oka', repeats: 'monthly' });
	write('Clean the bathroom', { due: addDays(today, 6) }, { doer: 'Oka', repeats: 'weekly' });
	write('Rent', { due: rentDay(1) }, rent);
	write('Fix the dripping tap', {}, { doer: 'Wira' });

	const pocket: Record<string, unknown>[] = [];
	const own = (name: Name, day: string, title: string, amount: number, category: Category = 'other') => pocket.push({ member_id: ids[name], title, amount, category, on_day: day });
	const payDay = (n: number) => { const day = dayInMonth(addMonths(thisMonth, n), 28); return day <= today ? day : dayInMonth(addMonths(thisMonth, n - 1), 28); };
	const pay: Record<Name, number> = { Wira: 6_400_000, Dimas: 5_100_000, Sari: 9_800_000, Oka: 5_700_000 };
	for (const name of names) {
		own(name, addDays(rentDay(-1), 0), 'Left from last month', Math.round(pay[name] * 0.55));
		own(name, payDay(0), 'Salary', pay[name]);
	}
	own('Wira', ago(18), 'Train pass', -350_000, 'transport');
	own('Wira', ago(13), 'Running shoes', -689_000, 'other');
	own('Wira', ago(7), 'Present for Mum', -240_000, 'other');
	own('Wira', ago(4), 'Cinema', -55_000, 'fun');
	own('Wira', ago(1), 'Lunch at work', -38_000, 'food');
	own('Dimas', ago(9), 'Guitar strings', -95_000, 'fun');
	own('Sari', ago(6), 'Dentist', -450_000, 'other');
	own('Oka', ago(2), 'Fuel', -60_000, 'transport');

	return { houseId, name: 'Rumah Nangka', nextNo: lines.length + 1, members, lines, shares, pocket, you: ids.Wira };
}

export async function createDemo(db: Db, visitor: string, lang: Lang = 'en', now = new Date()): Promise<Actor> {
	const key = createHash('sha256').update(visitor).digest('hex');
	const demo = buildDemo(now), say = (text: unknown) => (lang === 'id' && indonesian[text as string]) || text;
	for (const row of [...demo.lines, ...demo.pocket]) row.title = say(row.title);
	await db.tx(async (sql) => {
		await sql.query(`delete from demo_visit where at < now() - interval '1 hour'`);
		const [count] = await sql.query<{ n: number }>('select count(*)::int as n from demo_visit where visitor = $1', [key]);
		if (count!.n >= VISITS_PER_HOUR) throw new Problem((no) => no.visits, undefined, 429);
		await sql.query('insert into demo_visit (visitor) values ($1)', [key]);
		// Nothing runs in the background here, so opening a new house also clears away the old ones.
		await sql.query('delete from house where id in (select id from house where expires_at < now() limit 20)');

		await sql.query(`insert into house (id, name, time_zone, next_no, expires_at) values ($1, $2, $3, $4, now() + make_interval(hours => $5))`, [demo.houseId, say(demo.name), TIME_ZONE, demo.nextNo, LIFETIME_HOURS]);
		// "public." because PostgreSQL also has a built-in type called line.
		const rows = (table: string, list: object[], columns: string) =>
			sql.query(`insert into ${table} (house_id, ${columns}) select $1, ${columns} from jsonb_populate_recordset(null::public.${table}, $2::jsonb)`, [demo.houseId, JSON.stringify(list)]);
		await rows('member', demo.members, 'id, position, name, payday');
		await rows('line', demo.lines, 'id, no, title, kind, category, due_on, repeats, repeat_day, doer, split_mode, estimate, amount, paid_by, done_on, done_by, changed_by');
		await rows('share', demo.shares, 'line_id, member_id, value, amount');
		await rows('pocket', demo.pocket, 'member_id, title, amount, category, on_day');
	});
	return { houseId: demo.houseId, memberId: demo.you };
}

/** Someone changed the language with a demo house open. The lines it came with change too. */
export const translateDemo = (db: Db, houseId: string, lang: Lang) =>
	db.tx(async (sql) => {
		const pairs = JSON.stringify(Object.entries(indonesian).map(([en, id]) => (lang === 'id' ? { old: en, new: id } : { old: id, new: en })));
		const from = 'from jsonb_to_recordset($2::jsonb) as x(old text, new text)';
		await sql.query(`update house set name = x.new ${from} where id = $1 and name = x.old`, [houseId, pairs]);
		await sql.query(`update line set title = x.new ${from} where house_id = $1 and title = x.old and kind = 'job'`, [houseId, pairs]);
		await sql.query(`update pocket set title = x.new ${from} where house_id = $1 and title = x.old`, [houseId, pairs]);
	});
