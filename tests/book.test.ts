import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPerson, addPocket, removePerson, removePocket, setPayday } from '../src/lib/server/people.ts';
import { payBack, removeLine, saveLine, tick, untick } from '../src/lib/server/lines.ts';
import { house, NOW, testDb, TODAY } from './helpers.ts';

const db = await testDb();
const add = (h: Awaited<ReturnType<typeof house>>, who: string, over: Parameters<typeof h.line>[0]) => saveLine(db, h.as(who), null, 0, h.line(over), NOW);
const paid = (paidBy: string, on = TODAY) => ({ on, paidBy });

test('one line fills in all three sheets', async () => {
	const h = await house(db, 'Ana', 'Ben', 'Cy');
	await addPocket(db, h.as('Ana'), { title: 'Pay', category: 'other', amount: 1_000_000, way: 'in', on: TODAY }, NOW);
	const id = await add(h, 'Ana', { title: 'Rice cooker', cost: 300_000 });

	let b = await h.book('Ana');
	assert.equal(b.open[0]!.estimate, 300_000);
	assert.deepEqual([b.money.cash, b.money.reserved, b.money.free], [1_000_000, 100_000, 900_000]);
	assert.deepEqual(await h.balances(), { Ana: 0, Ben: 0, Cy: 0 }, 'an estimate is not a debt');

	await saveLine(db, h.as('Ana'), id, 1, h.line({ title: 'Rice cooker', cost: 286_000, done: paid(h.id('Ana')) }), NOW);
	b = await h.book('Ana');
	assert.equal(b.open.length, 0);
	assert.equal(b.done[0]!.shares.reduce((s, x) => s + x.amount, 0), 286_000);
	const mine = b.done[0]!.shares.find((s) => s.id === h.id('Ana'))!.amount;
	assert.deepEqual([b.money.cash, b.money.coming, b.money.free], [714_000, 286_000 - mine, 714_000]);
	assert.deepEqual(b.money.spent, [{ category: 'home', amount: mine }]);
	assert.equal(b.transfers.length, 2);
	assert.equal((await h.book('Ben')).money.owes, b.transfers.find((t) => t.from === h.id('Ben'))!.amount);
});

test('paying back clears the debt and counts once', async () => {
	const h = await house(db, 'Ana', 'Ben');
	await add(h, 'Ana', { cost: 90_001, done: paid(h.id('Ana')) });
	const [t] = (await h.book('Ben')).transfers;
	await assert.rejects(payBack(db, h.as('Ben'), t!.from, t!.to, t!.amount - 1, NOW), /changed/);
	await payBack(db, h.as('Ben'), t!.from, t!.to, t!.amount, NOW);
	await assert.rejects(payBack(db, h.as('Ben'), t!.from, t!.to, t!.amount, NOW), /changed/);
	assert.deepEqual(await h.balances(), { Ana: 0, Ben: 0 });
	const ana = await h.book('Ana');
	assert.equal(ana.money.cash, -90_001 + t!.amount);
	assert.equal(ana.done[0]!.title, 'Ben paid Ana back');
	assert.equal(ana.money.spent[0]!.amount, 90_001 - t!.amount, 'getting money back is not income, and paying back is not spending');
	await untick(db, h.as('Ana'), ana.done[0]!.id, 1);
	assert.equal((await h.balances()).Ben, -t!.amount);
});

test('others can’t tick or undo a payback between two people', async () => {
	const h = await house(db, 'Ana', 'Ben', 'Cy');
	await add(h, 'Ana', { cost: 1000, people: [{ id: h.id('Ben'), value: 1 }], done: paid(h.id('Ana')) });
	await assert.rejects(payBack(db, h.as('Cy'), h.id('Ben'), h.id('Ana'), 1000, NOW), /two people/);
	await payBack(db, h.as('Ana'), h.id('Ben'), h.id('Ana'), 1000, NOW);
	const line = (await h.book('Cy')).done[0]!;
	await assert.rejects(untick(db, h.as('Cy'), line.id, line.version), /two people/);
	await assert.rejects(removeLine(db, h.as('Cy'), line.id, line.version), /two people/);
});

test('two people tapping at the same moment record one payback', async () => {
	const h = await house(db, 'Ana', 'Ben');
	await add(h, 'Ana', { cost: 50_000, done: paid(h.id('Ana')) });
	const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => payBack(db, h.as(i % 2 ? 'Ana' : 'Ben'), h.id('Ben'), h.id('Ana'), 25_000, NOW)));
	assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
	assert.deepEqual(await h.balances(), { Ana: 0, Ben: 0 });
});

test('ten people writing at once all get their own number', async () => {
	const h = await house(db, 'Ana', 'Ben');
	await Promise.all(Array.from({ length: 10 }, (_, i) => add(h, i % 2 ? 'Ana' : 'Ben', { cost: 1000 + i, done: paid(h.id('Ana')) })));
	const b = await h.book('Ana');
	assert.deepEqual(b.done.map((l) => l.no).sort((x, y) => x - y), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
	assert.equal(b.people.reduce((s, p) => s + p.balance, 0), 0);
});

test('a change made on an old copy is refused', async () => {
	const h = await house(db, 'Ana', 'Ben');
	const id = await add(h, 'Ana', { title: 'Old' });
	const results = await Promise.allSettled(['x', 'y', 'z'].map((title) => saveLine(db, h.as('Ben'), id, 1, h.line({ title }), NOW)));
	assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
	await assert.rejects(removeLine(db, h.as('Ana'), id, 1), /changed this line/);
});

test('repeating lines come back once, and unticking takes the next one away again', async () => {
	const h = await house(db, 'Ana', 'Ben');
	const rent = await add(h, 'Ana', { title: 'Rent', due: '2026-10-31', repeats: 'monthly', cost: 1_000_001, mode: 'parts', people: [{ id: h.id('Ana'), value: 2 }, { id: h.id('Ben'), value: 1 }] });
	await saveLine(db, h.as('Ana'), rent, 1, h.line({ title: 'Rent', due: '2026-10-31', repeats: 'monthly', cost: 1_100_000, mode: 'parts', people: [{ id: h.id('Ana'), value: 2 }, { id: h.id('Ben'), value: 1 }], done: paid(h.id('Ben')) }), NOW);
	let [next] = (await h.book('Ana')).open;
	assert.deepEqual([next!.due, next!.estimate, next!.mode], ['2026-11-30', 1_100_000, 'parts'], 'a bill never skips a month');
	await saveLine(db, h.as('Ana'), next!.id, 1, h.line({ title: 'Rent', due: '2026-11-30', repeats: 'monthly', cost: 1_100_000, done: paid(h.id('Ben')) }), NOW);
	[next] = (await h.book('Ana')).open;
	assert.equal(next!.due, '2026-12-31', 'and goes back to the 31st');
	const done = (await h.book('Ana')).done[0]!;
	await untick(db, h.as('Ana'), done.id, done.version);
	assert.deepEqual((await h.book('Ana')).open.map((l) => l.due), ['2026-11-30']);

	const bins = await add(h, 'Ana', { title: 'Bins', due: '2026-12-03', repeats: 'weekly' });
	await tick(db, h.as('Ben'), bins, 1, NOW);
	await tick(db, h.as('Ben'), bins, 2, NOW);
	assert.deepEqual((await h.book('Ana')).open.filter((l) => l.title === 'Bins').map((l) => l.due), ['2026-12-24'], 'a late chore skips the weeks it missed');
});

test('a line with a price can’t be ticked without saying what it cost', async () => {
	const h = await house(db, 'Ana');
	const id = await add(h, 'Ana', { cost: 5000 });
	await assert.rejects(tick(db, h.as('Ana'), id, 1, NOW), /what it cost/);
});

test('changing the price of a finished line corrects everyone’s share', async () => {
	const h = await house(db, 'Ana', 'Ben', 'Cy');
	const id = await add(h, 'Ana', { cost: 100, done: paid(h.id('Ana')) });
	await saveLine(db, h.as('Ben'), id, 1, h.line({ cost: 200, mode: 'exact', people: [{ id: h.id('Ben'), value: 150 }, { id: h.id('Cy'), value: 50 }], done: paid(h.id('Ana')) }), NOW);
	assert.deepEqual(await h.balances(), { Ana: 200, Ben: -150, Cy: -50 });
	await saveLine(db, h.as('Ben'), id, 2, h.line({ cost: null, done: paid(h.id('Ana')) }), NOW);
	assert.deepEqual(await h.balances(), { Ana: 0, Ben: 0, Cy: 0 });
});

test('bad input is refused with the field it is about', async () => {
	const h = await house(db, 'Ana', 'Ben'), other = await house(db, 'Eve');
	const ana = [{ id: h.id('Ana'), value: 1 }];
	const cases: [string, Parameters<typeof h.line>[0]][] = [
		['title', { title: '  ' }], ['title', { title: 'x'.repeat(81) }], ['due', { due: '2026-02-30' }], ['due', { repeats: 'weekly' }],
		['cost', { cost: 0 }], ['cost', { cost: 1.5 }], ['cost', { cost: 2e12 }], ['people', { people: [] }], ['people', { people: [...ana, ...ana] }],
		['people', { cost: 100, mode: 'exact', people: [{ id: h.id('Ana'), value: 60 }] }], ['people', { cost: 100, mode: 'parts', people: [{ id: h.id('Ana'), value: 0 }] }],
		['people', { people: [{ id: other.id('Eve'), value: 1 }] }], ['doer', { doer: other.id('Eve') }], ['paidBy', { cost: 100, done: paid(other.id('Eve')) }],
		['doneOn', { done: { on: '2026-12-25', paidBy: null } }], ['category', { category: 'toString' }]
	];
	for (const [field, over] of cases) await assert.rejects(add(h, 'Ana', over), { field }, field);
	assert.equal((await h.book('Ana')).open.length, 0, 'and nothing half-written stays behind');
});

test('the database itself refuses shares that don’t add up', async () => {
	const h = await house(db, 'Ana', 'Ben');
	const id = await add(h, 'Ana', { cost: 1000, done: paid(h.id('Ana')) });
	await assert.rejects(db.query('update share set amount = amount + 1 where line_id = $1 and member_id = $2', [id, h.id('Ben')]), /add up/);
	await assert.rejects(db.query('update line set amount = 999 where id = $1', [id]), /add up/);
	await assert.rejects(db.query('delete from share where line_id = $1 and member_id = $2', [id, h.id('Ben')]), /add up/);
	assert.equal((await h.balances()).Ben, -500);
});

test('one house can’t reach another', async () => {
	const h = await house(db, 'Ana', 'Ben'), other = await house(db, 'Eve');
	const eve = other.as('Eve');
	const id = await add(h, 'Ana', { cost: 1000, done: paid(h.id('Ana')) });
	await addPocket(db, h.as('Ana'), { title: 'Secret', category: 'fun', amount: 5, way: 'out', on: TODAY }, NOW);
	const pocketId = (await h.book('Ana')).money.pocket[0]!.id;
	await assert.rejects(saveLine(db, eve, id, 1, other.line({ done: paid(eve.memberId) }), NOW), { status: 404 });
	await assert.rejects(untick(db, eve, id, 1), { status: 404 });
	await assert.rejects(removeLine(db, eve, id, 1), { status: 404 });
	await assert.rejects(tick(db, eve, 'not-an-id', 1), { status: 404 });
	await assert.rejects(removePerson(db, eve, h.id('Ben')), { status: 404 });
	await assert.rejects(removePocket(db, eve, pocketId), { status: 404 });
	await assert.rejects(payBack(db, { houseId: other.houseId, memberId: h.id('Ben') }, h.id('Ben'), h.id('Ana'), 500, NOW), { status: 409 });
	assert.equal((await other.book('Eve')).done.length, 0);
});

test('private money stays private, even inside the house', async () => {
	const h = await house(db, 'Ana', 'Ben');
	await addPocket(db, h.as('Ana'), { title: 'Surprise for Ben', category: 'fun', amount: 77_123, way: 'out', on: TODAY }, NOW);
	const ana = await h.book('Ana'), seen = JSON.stringify(await h.book('Ben'));
	assert.equal(ana.money.cash, -77_123);
	assert.ok(!seen.includes('Surprise') && !seen.includes('77123'));
	await assert.rejects(removePocket(db, h.as('Ben'), ana.money.pocket[0]!.id), { status: 404 });
	await removePocket(db, h.as('Ana'), ana.money.pocket[0]!.id);
});

test('payday decides how much of the list is set aside', async () => {
	const h = await house(db, 'Ana');
	await add(h, 'Ana', { cost: 10, due: '2026-12-28' });
	await add(h, 'Ana', { cost: 200, due: '2026-12-29' });
	await add(h, 'Ana', { cost: 3000 });
	assert.equal((await h.book('Ana')).money.reserved, 3010);
	await setPayday(db, h.as('Ana'), 30);
	assert.equal((await h.book('Ana')).money.reserved, 3210);
	await assert.rejects(setPayday(db, h.as('Ana'), 32), { field: 'payday' });
});

test('people can move in, and move out once they are settled', async () => {
	const h = await house(db, 'Ana', 'Ben');
	await addPerson(db, h.as('Ana'), ' Cy ');
	await assert.rejects(addPerson(db, h.as('Ana'), 'cy'), /already/);
	await add(h, 'Ana', { cost: 1000, done: paid(h.id('Ana')) });
	await assert.rejects(removePerson(db, h.as('Ana'), h.id('Ben'), NOW), /still owes 500/);
	await payBack(db, h.as('Ana'), h.id('Ben'), h.id('Ana'), 500, NOW);
	const chore = await add(h, 'Ana', { doer: h.id('Ben') });
	await removePerson(db, h.as('Ana'), h.id('Ben'), NOW);
	const b = await h.book('Ana');
	assert.equal(b.open.find((l) => l.id === chore)!.doer, null);
	assert.ok(b.people.find((p) => p.name === 'Ben')!.left);
	assert.equal(b.done.length, 2, 'what happened stays on the list');
	await assert.rejects(add(h, 'Ana', { doer: h.id('Ben') }), { field: 'doer' });
	await assert.rejects(removePerson(db, h.as('Ana'), h.id('Ana'), NOW), /yourself/);
});

test('random house life: every balance stays explained by the lines', async () => {
	const names = ['Ana', 'Ben', 'Cy', 'Di'], h = await house(db, ...names);
	let seed = 7;
	const random = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n; };
	for (let i = 0; i < 40; i++) {
		const people = names.filter(() => random(3)).map((n) => ({ id: h.id(n), value: 1 + random(5) }));
		if (!people.length) continue;
		await add(h, names[random(4)]!, { cost: 1 + random(900_000), mode: random(2) ? 'even' : 'parts', people, done: paid(h.id(names[random(4)]!)) });
		if (i % 7 === 0) for (const t of (await h.book('Ana')).transfers) await payBack(db, { houseId: h.houseId, memberId: t.from }, t.from, t.to, t.amount, NOW);
	}
	const b = await h.book('Ana');
	assert.equal(b.people.reduce((s, p) => s + p.balance, 0), 0);
	for (const t of b.transfers) await payBack(db, { houseId: h.houseId, memberId: t.to }, t.from, t.to, t.amount, NOW);
	assert.deepEqual(Object.values(await h.balances()), [0, 0, 0, 0]);
});
