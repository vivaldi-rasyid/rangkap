import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../src/lib/dates.ts';
import { loadBook } from '../src/lib/server/book.ts';
import { buildDemo, createDemo, indonesian, translateDemo } from '../src/lib/server/demo.ts';
import { endSession, findActor, startSession, viewAs } from '../src/lib/server/session.ts';
import { house, testDb } from './helpers.ts';

const db = await testDb();

test('the demo house adds up, whatever day it is opened', async () => {
	for (const day of ['2027-01-01', '2027-02-28', '2028-03-31', '2026-12-24']) {
		const now = new Date(`${day}T05:00:00Z`);
		const b = await loadBook(db, await createDemo(db, `day ${day}`, 'en', now), null, now);
		assert.equal(b.people.reduce((s, p) => s + p.balance, 0), 0);
		assert.ok(b.open.length >= 8 && b.done.length >= 1 && b.transfers.length >= 1, day);
		assert.ok(b.money.cash > 0 && b.money.free > 0, `${day}: ${b.money.cash} ${b.money.free}`);
		assert.ok(b.done.every((l) => l.doneOn! <= day));
		assert.ok(b.months.older);
	}
});

test('no two visitors share a house', () => {
	const a = buildDemo(), b = buildDemo();
	assert.notEqual(a.houseId, b.houseId);
	assert.ok(!b.members.some((m) => a.members.some((x) => x.id === m.id)));
	assert.ok(addDays('2026-12-31', 1) === '2027-01-01');
});

test('a visitor can’t fill the database with demo houses', async () => {
	const visitor = `visitor ${Math.random()}`;
	for (let i = 0; i < 20; i++) await createDemo(db, visitor);
	await assert.rejects(createDemo(db, visitor), { status: 429 });
});

test('sessions open one house, and only while it exists', async () => {
	const h = await house(db, 'Ana', 'Ben'), other = await house(db, 'Eve');
	const token = await startSession(db, h.as('Ana'));
	assert.deepEqual(await findActor(db, token), h.as('Ana'));
	assert.equal(await findActor(db, 'made up'), null);
	await viewAs(db, token, h.as('Ana'), h.id('Ben'));
	assert.deepEqual(await findActor(db, token), h.as('Ben'));
	await assert.rejects(viewAs(db, token, h.as('Ben'), other.id('Eve')), { status: 404 });
	await db.query(`update house set expires_at = now() - interval '1 second' where id = $1`, [h.houseId]);
	assert.equal(await findActor(db, token), null);
	const again = await startSession(db, other.as('Eve'));
	await endSession(db, again);
	assert.equal(await findActor(db, again), null);
});

test('the demo speaks both languages, and changes with the visitor', async () => {
	const demo = buildDemo(), titles = [...demo.lines.filter((l) => l.kind === 'job'), ...demo.pocket].map((row) => row.title as string);
	assert.deepEqual([demo.name, ...titles].filter((t) => !indonesian[t]), [], 'every title has a translation');
	assert.equal(new Set(Object.values(indonesian)).size, Object.keys(indonesian).length, 'two titles with one translation could not change back');

	const actor = await createDemo(db, `visitor ${Math.random()}`, 'id');
	const read = async () => { const b = await loadBook(db, actor); return { house: b.house, titles: b.open.map((l) => l.title), balances: b.people.map((p) => p.balance) }; };
	const first = await read();
	assert.equal(first.house, 'Kos Nangka');
	assert.ok(first.titles.includes('Isi gas'));
	await db.query(`update line set title = 'Beli sapu' where house_id = $1 and title = 'Isi gas'`, [actor.houseId]);
	await translateDemo(db, actor.houseId, 'en');
	const english = await read();
	assert.equal(english.house, 'Rumah Nangka');
	assert.ok(english.titles.includes('Rent') && english.titles.includes('Beli sapu'), 'what a visitor wrote stays');
	assert.deepEqual(english.balances, first.balances);
});
