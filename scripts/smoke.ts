// Walks through the whole story over plain HTTP, against a production build that is already running:
//   npm run smoke -- http://localhost:3000
import assert from 'node:assert/strict';

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '');
let cookie = '';

async function get(path: string) {
	const res = await fetch(base + path, { headers: { cookie }, redirect: 'manual' });
	return { status: res.status, to: res.headers.get('location'), html: await res.text() };
}
async function post(path: string, fields: Record<string, string | string[]>, origin = base) {
	const body = new URLSearchParams();
	for (const [name, value] of Object.entries(fields)) for (const v of [value].flat()) body.append(name, v);
	const res = await fetch(base + path, { method: 'POST', body, headers: { cookie, origin, accept: 'text/html' }, redirect: 'manual' });
	for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0]!;
	return { status: res.status, to: res.headers.get('location'), html: await res.text() };
}
const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const front = await get('/');
assert.equal(front.status, 200);
assert.match(front.html, /linkedin\.com\/in\/mvivaldirasyid/);
assert.equal((await get('/house')).to, '/', 'without a house you go back to the first page');
assert.equal((await get('/nothing')).status, 404);
assert.equal((await post('/?/demo', {}, 'https://elsewhere.example')).status, 403, 'another site cannot send forms here');

const indonesian = await (await fetch(base, { headers: { 'accept-language': 'id-ID,id;q=0.9,en;q=0.8' } })).text();
assert.match(indonesian, /<html lang="id"/);
assert.match(indonesian, /Tulis sekali/);
assert.equal((await post('/language', { lang: 'id' }, 'https://elsewhere.example')).status, 403);
assert.equal((await post('/language', { lang: 'xx', back: 'https://elsewhere.example/' })).to, '/', 'the language button only leads back to this site');

const opened = await post('/?/demo', {});
assert.equal(opened.status, 303);
assert.equal(opened.to, '/house');

let page = await get('/house');
assert.equal(page.status, 200);
const people = new Map([...page.html.matchAll(/<button[^>]*name="person"[^>]*value="([^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[2]!.trim(), m[1]!]));
assert.deepEqual([...people.keys()], ['Wira', 'Dimas', 'Sari', 'Oka']);
const id = (name: string) => people.get(name)!;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

const line = { version: '0', done: '1', title: 'Smoke test kettle', category: 'home', due: '', repeats: 'none', doer: '', cost: '286,000', paidBy: id('Wira'), doneOn: today, mode: 'even', share: [id('Wira'), id('Dimas'), id('Sari')] };
assert.equal((await post('/house?/save', { ...line, cost: '28,60' })).status, 400, 'an unclear amount is refused');
assert.equal((await post('/house?/save', line)).status, 200);
page = await get('/house');
const shares = /Smoke test kettle 286,000 You ([\d,]+), Dimas ([\d,]+), Sari ([\d,]+)/.exec(text(page.html));
assert.ok(shares, 'the finished line shows who pays what');
assert.equal(shares.slice(1).reduce((sum, s) => sum + Number(s.replaceAll(',', '')), 0), 286_000);

assert.equal((await post('/house?/pocket', { title: 'Secret present', category: 'other', amount: '45k', way: 'out', on: today })).status, 200);
assert.match((await get('/house')).html, /Secret present/);
await post('/house?/as', { person: id('Dimas') });
page = await get('/house');
assert.match(page.html, /Smoke test kettle/);
assert.doesNotMatch(page.html, /Secret present/, 'private money never reaches a housemate, not even in the page source');

assert.equal((await post('/house?/leave', {})).status, 303);
assert.equal((await get('/house')).to, '/');
console.log(`Everything works at ${base}`);
