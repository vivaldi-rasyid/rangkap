import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digits, MAX_AMOUNT, parseAmount, rupiah } from '../src/lib/money.ts';
import { divide, settle, sharesFor, type Share } from '../src/lib/split.ts';

const total = (shares: { amount: number }[]) => shares.reduce((sum, s) => sum + s.amount, 0);

// A small seeded generator, so a failure can be repeated.
let seed = 20261224;
const random = (max: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % max; };

test('286,000 between three people leaves nothing over', () => {
	assert.deepEqual(divide(286_000, ['a', 'b', 'c'].map((id) => ({ id, weight: 1 }))).map((s) => s.amount), [95_334, 95_333, 95_333]);
});

test('the extra rupiah takes turns', () => {
	const people = ['a', 'b', 'c'].map((id) => ({ id, weight: 1 }));
	const paidExtra = [0, 1, 2, 3].map((turn) => divide(100, people, turn).find((s) => s.amount === 34)!.id);
	assert.deepEqual(paidExtra, ['a', 'b', 'c', 'a']);
});

test('20,000 random bills: shares add up to exactly the total, and nobody is off by a whole rupiah', () => {
	for (let i = 0; i < 20_000; i++) {
		const amount = i % 50 === 0 ? MAX_AMOUNT - random(1000) : random(5_000_000);
		const portions = Array.from({ length: 1 + random(10) }, (_, id) => ({ id: String(id), weight: 1 + random(99) }));
		const shares = divide(amount, portions, random(1000));
		assert.equal(total(shares), amount);
		const weights = portions.reduce((s, p) => s + p.weight, 0);
		shares.forEach((s, k) => {
			assert.ok(Number.isSafeInteger(s.amount) && s.amount >= 0);
			const off = BigInt(s.amount) * BigInt(weights) - BigInt(amount) * BigInt(portions[k]!.weight);
			assert.ok(off > -BigInt(weights) && off < BigInt(weights));
		});
	}
});

test('exact amounts must add up', () => {
	const people = [{ id: 'a', value: 60 }, { id: 'b', value: 39 }];
	assert.equal(sharesFor('exact', 100, people), null);
	assert.equal(total(sharesFor('exact', 99, people)!), 99);
});

/** The fewest payments, found the slow way: try every way to put people into groups that cancel out. */
function fewest(amounts: number[]): number {
	const open = amounts.filter(Boolean);
	let best = 0;
	const place = (i: number, sums: number[]) => {
		if (i === open.length) { if (sums.every((s) => s === 0)) best = Math.max(best, sums.length); return; }
		sums.forEach((_, k) => { sums[k]! += open[i]!; place(i + 1, sums); sums[k]! -= open[i]!; });
		place(i + 1, [...sums, open[i]!]);
	};
	place(0, []);
	return open.length - best;
}

test('settling up clears every balance with the fewest payments', () => {
	for (let i = 0; i < 400; i++) {
		const amounts = Array.from({ length: 1 + random(6) }, () => random(9) - 4);
		amounts.push(-amounts.reduce((s, a) => s + a, 0));
		const balances: Share[] = amounts.map((amount, id) => ({ id: String(id), amount }));
		const after = new Map(balances.map((b) => [b.id, b.amount]));
		const transfers = settle(balances);
		for (const t of transfers) {
			assert.ok(t.amount > 0 && t.from !== t.to);
			after.set(t.from, after.get(t.from)! + t.amount);
			after.set(t.to, after.get(t.to)! - t.amount);
		}
		assert.ok([...after.values()].every((v) => v === 0));
		assert.equal(transfers.length, fewest(amounts));
	}
});

test('settling up handles a full house, and refuses books that do not balance', () => {
	const ten = Array.from({ length: 10 }, (_, i) => ({ id: String(i), amount: i < 5 ? 1000 * (i + 1) : -1000 * (i - 4) }));
	assert.equal(settle(ten).length, 5);
	assert.throws(() => settle([{ id: 'a', amount: 1 }]));
	assert.deepEqual(settle([]), []);
});

test('amounts as people type them', () => {
	for (const text of ['286000', '286,000', '286.000', 'Rp 286.000', 'rp286,000', '286k', ' 286 K ']) assert.equal(parseAmount(text), 286_000, text);
	assert.equal(parseAmount('1.250.000'), 1_250_000);
	assert.equal(parseAmount('0'), 0);
	for (const text of ['', '286.5', '28,60', '1,250.000', '-5', '1e6', '1,5jt', 'abc', '2000000000000']) assert.equal(parseAmount(text), null, text);
	for (const text of ['286rb', '286 ribu', 'Rp 286 RB']) assert.equal(parseAmount(text), 286_000, text);
	assert.equal(parseAmount('2jt'), 2_000_000);
	assert.equal(digits(-1500), '\u22121,500');
	assert.equal(rupiah(1500), 'Rp1,500');
	assert.equal(rupiah(-1500, 'id'), '\u2212Rp1.500');
});
