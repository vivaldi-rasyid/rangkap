import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickLang } from '../src/lib/lang.ts';

test('the browser decides the first language', () => {
	for (const list of ['id', 'id-ID,id;q=0.9,en-US;q=0.8', 'in', 'jv, id;q=0.8, en;q=0.5']) assert.equal(pickLang(list), 'id', list);
	for (const list of [null, '', '*', 'en-US,en;q=0.9,id;q=0.8', 'nl,de;q=0.7', 'de, en;q=0.8, id;q=0.5']) assert.equal(pickLang(list), 'en', String(list));
});
