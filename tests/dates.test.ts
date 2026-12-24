import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayIn, dueText, isDay, nextDue, nextPayday } from '../src/lib/dates.ts';

test('monthly lines come back to the day they started on', () => {
	assert.equal(nextDue('2027-01-31', 'monthly', 31), '2027-02-28');
	assert.equal(nextDue('2027-02-28', 'monthly', 31), '2027-03-31');
	assert.equal(nextDue('2028-01-31', 'monthly', 31), '2028-02-29');
	assert.equal(nextDue('2026-12-05', 'monthly', 5), '2027-01-05');
	assert.equal(nextDue('2026-12-28', 'weekly', 28), '2027-01-04');
	assert.equal(nextDue('2026-12-28', 'none', 28), null);
});

test('payday is today or later', () => {
	assert.equal(nextPayday('2026-12-24', 28), '2026-12-28');
	assert.equal(nextPayday('2026-12-28', 28), '2026-12-28');
	assert.equal(nextPayday('2026-12-29', 28), '2027-01-28');
	assert.equal(nextPayday('2027-02-10', 31), '2027-02-28');
});

test('a day is a day in the house, not in London', () => {
	assert.equal(dayIn('Asia/Jakarta', new Date('2026-12-24T18:00:00Z')), '2026-12-25');
	assert.ok(isDay('2028-02-29'));
	for (const bad of ['2027-02-29', '2026-13-01', '24-12-2026', '', '1999-01-01']) assert.ok(!isDay(bad), bad);
});

test('due dates in words', () => {
	const say = (due: string) => dueText(due, '2026-12-24');
	assert.deepEqual(['2026-12-20', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-27', '2027-01-05'].map(say),
		['20 Dec, 4 days overdue', 'Yesterday, overdue', 'Today', 'Tomorrow', 'Sunday', '5 Jan']);
});
