# Rangkap

A shared list for people who live together. You write a job once. When it's done, what it cost and who owes whom are written down too.

It's a to-do list, a money tracker and a bill splitter in one, and all three read the same lines. The name comes from *nota rangkap*, the carbon-copy receipt pad that shops in Indonesia use: you write on the white sheet, and the ink goes through to the pink one and the yellow one.

Rangkap is a portfolio project by **Vivaldi Rasyid**. You can reach me on [LinkedIn](https://www.linkedin.com/in/mvivaldirasyid/).

**Live demo:** https://rangkapporto.vercel.app (no account needed)

## What it does

| Sheet | What you see |
| --- | --- |
| **To do** (white) | Jobs with a due date, who does them, and whether they come back every week or month |
| **Money** (pink) | What you have, what you owe, and what's really free to spend until payday |
| **Split** (yellow) | Who shares each cost, and the fewest payments that settle the whole house |

- **One tick fills in three sheets.** Tick "Rice cooker", type 286,000, and your part, your housemates' parts and everyone's balance change together.
- **A debt is a job too.** If you owe Sari, "Pay Sari back" is on your list with the amount. Tick it and you're even.
- **Your own money stays yours.** Pay and private spending are on your pink sheet only. Housemates never receive them, not even hidden in the page.
- **A plan is not a debt.** Costs that haven't happened yet are set aside from your free money, but nobody owes anything until the line is ticked.

It speaks Indonesian and English. The browser's language decides which one you see first, and a button at the top switches, demo house included. Both sets of texts are in `src/lib/words`, and the type check fails if one of them misses a sentence.

The demo needs no account. Each visitor gets their own copy of an invented house with four invented people, and can look at it as any of them. It's deleted after 24 hours.

## Run it

You need Node.js 24 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3300. There's no database to install: during development the app uses PostgreSQL compiled to WebAssembly and keeps its data in `data/dev`.

### Checks

```sh
npm run check     # types
npm test          # tests, on the built-in database
```

To run the same tests on a real PostgreSQL server, which is what makes the race tests mean something, start the one in `docker-compose.yml` and point the tests at it:

```sh
npm run db
DATABASE_URL=postgres://rangkap:rangkap@127.0.0.1:5433/rangkap npm test
```

In PowerShell, set the variable first with `$env:DATABASE_URL = 'postgres://rangkap:rangkap@127.0.0.1:5433/rangkap'`.

With the production build running (see [Put it online](#put-it-online)), `npm run smoke -- http://localhost:3000` walks through the whole story over HTTP: it opens a demo house, writes a shared cost, checks the shares, and looks for private money where it shouldn't be. GitHub runs all of these on every push.

## How it's built

SvelteKit, TypeScript and PostgreSQL. There is no component library and no ORM.

```
src/lib/split.ts          dividing an amount, and settling up
src/lib/money.ts          reading and writing rupiah
src/lib/dates.ts          paydays and repeating days
src/lib/server/schema.ts  the tables and the rules they enforce
src/lib/server/lines.ts   writing, ticking and paying back
src/lib/server/book.ts    everything one person sees on the open pad
src/routes/house          the pad
tests/                    the tests
```

### Decisions worth explaining

**Money is whole rupiah.** There are no fractions, so nothing gets lost in one. `28,60` or `286.5` could mean two things, so the app asks again instead of guessing.

**Shares always add up to the total.** 286,000 split three ways is 95,334 + 95,333 + 95,333. The leftover rupiah goes to a different person on each line, so it isn't always the same one who pays it. The database checks the sum itself and refuses a line whose shares don't match its cost.

**Balances are never stored.** They are added up from the lines each time. A payback is a line as well: the person who owed paid, and all of it was for the other person. So correcting an old price corrects every balance, and there is no second number that could disagree.

**The fewest payments.** The app looks for groups of people whose debts cancel out among themselves, which gives the true minimum and not just a small number. That search grows quickly with the number of people, so a house has at most ten.

**Two people tapping at once.** Writes to one house wait for each other, and every change says which version of the line it was based on. If two housemates tick the same payback at the same moment, it's recorded once.

**Houses can't reach each other.** Every reference to a person includes the house, so the database rejects a line that points at someone in another one.

### What is tested

The tests cover the arithmetic (including thousands of random amounts and splits), repeating dates at month ends, changes made on an old copy, ten writes at the same moment, access between houses, and privacy inside a house. One test plays out random house life and checks after every step that the balances are still explained by the lines.

## Limits

- It keeps notes and never moves money.
- There are only demo houses. Real accounts and invitations would come next.
- Rupiah only.
- Someone else's change shows up when you come back to the tab, not live.
- With JavaScript switched off you can read everything and tick free jobs, but the form for writing a line doesn't open.

## Put it online

The app needs one setting, `DATABASE_URL`, with the address of a PostgreSQL database. The tables are created on the first visit.

It's set up for Vercel with a Neon database in the same region (`iad1`), and both have a free plan. Anywhere else, `npm run build` makes a normal Node.js server that starts with `node build`. Set `ORIGIN` to the address people will use.

The design is described in [DESIGN.md](DESIGN.md).
