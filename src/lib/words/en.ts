import type { Category } from '../categories.ts';
import { daysBetween, monthName as monthNameIn, shortDay as shortDayIn, weekday } from '../dates.ts';
import { digits as digitsIn, rupiah as rupiahIn } from '../money.ts';
import type { SplitMode } from '../split.ts';

const digits = (amount: number) => digitsIn(amount, 'en');
const shortDay = (day: string) => shortDayIn(day, 'en');

export const en = {
	digits, shortDay,
	rupiah: (amount: number) => rupiahIn(amount, 'en'),
	monthName: (month: string) => monthNameIn(month, 'en'),
	due(due: string, today: string): string {
		const n = daysBetween(today, due);
		if (n < -1) return `${shortDay(due)}, ${-n} days overdue`;
		if (n === -1) return 'Yesterday, overdue';
		if (n === 0) return 'Today';
		if (n === 1) return 'Tomorrow';
		return n < 7 ? weekday(due, 'en') : shortDay(due);
	},

	// The same word at the start of a sentence and inside one.
	You: 'You', you: 'you',
	me: (name: string) => `${name} (you)`,
	kinds: { home: 'Home', food: 'Food', bills: 'Bills', transport: 'Transport', fun: 'Fun', other: 'Other' } as Record<Category, string>,
	sheets: { todo: 'To do', money: 'Money', split: 'Split' },
	saving: 'Saving', loading: 'Loading', close: 'Close', kindOfCost: 'Kind of cost',

	maker: { by: 'Rangkap is a portfolio project, designed and built by', linkedin: 'Contact me on LinkedIn', code: 'See the code on GitHub', note: 'The house, the people and the prices in it are made up. Rangkap only keeps notes. It never moves money.' },

	front: {
		title: 'Rangkap: chores, money and shared bills on one pad',
		description: 'For people who share a home. Write a job once. When it’s done, what it cost and who owes whom are filled in too.',
		nav: 'Main', madeBy: 'Made by', once: 'Write it once',
		lead: 'Rangkap is a shared list for people who live together. Tick a job, and what it cost and who owes whom are written down too.',
		preparing: 'Preparing your house', again: 'Start a fresh demo house', open: 'Open the demo house', back: 'Back to your house',
		ended: 'That demo house has been cleared away. Open a new one.', noAccount: 'No account needed. You get your own copy for a day.',
		try: 'Try a line', example: 'Rice cooker', something: 'Something', price: 'Price (Rp)', sharedBy: 'Shared by', people: (n: number) => `${n} people`,
		needAmount: 'Write a whole amount, such as 286,000.', look: 'Look at the other two sheets.', now: 'Now tick the box.',
		youPaid: 'You paid', yourPart: 'Your part', comesBack: 'Comes back to you', addsUp: 'Adds up to',
		aside: (amount: number | null) => amount === null ? 'Nothing is set aside yet.' : `About ${digits(amount)} of your money is set aside until it’s bought.`,
		plan: 'Nobody owes anything yet. A plan isn’t a debt.',
		facts: [
			['A debt is a job too', 'If you paid, “Pay you back” appears on your housemates’ lists with the amount. They tick it and you’re even.'],
			['Your own money stays yours', 'Pay, savings and private spending are on your pink sheet only. Housemates see what the house shares, and nothing else.'],
			['The odd rupiah takes turns', '286,000 doesn’t divide by three. The shares still add up to exactly the total, and a different person pays the extra rupiah each time.']
		]
	},

	top: {
		house: 'House', people: 'People', viewAs: 'View as', leave: 'Leave the demo',
		demo: (hours: number) => `Demo with made-up people. It’s deleted in ${hours} ${hours === 1 ? 'hour' : 'hours'}.`
	},

	pad: {
		linesOpen: (n: number): string => (n === 1 ? 'line open' : 'lines open'), write: 'Write a line',
		freeUntil: (day: string) => `free until ${shortDay(day)}`, have: 'You have', owe: 'You owe the house', openPart: 'Your part of the open lines', coming: 'Coming back to you, not counted yet',
		addOwn: 'Add your own money', payday: 'Payday is on day', paydayChanged: 'Payday is changed.',
		toPay: 'to pay back', toGet: 'comes back to you', even: 'Even', oweNothing: 'you owe nothing',
		settles: 'What settles the house', pays: (from: string, to: string, fromMe: boolean) => `${from} ${fromMe ? 'pay' : 'pays'} ${to}`,
		payments: (n: number) => (n === 1 ? 'One payment is enough.' : `${n} payments, the fewest that can do it.`), nobodyOwes: 'Nobody owes anybody anything.',

		openLines: 'Open lines', nothingLeft: 'Nothing left to do. Write a line when something comes up.',
		payTo: (name: string) => `Pay ${name} back`, paysYou: (name: string) => `${name} pays you back`,
		whenPaid: 'Tick it when you have paid', whenGot: 'Tick it when you have the money',
		tickPaid: (name: string) => `Tick: you paid ${name} back`, tickGot: (name: string) => `Tick: ${name} paid you back`,
		nowEven: (name: string) => `You and ${name} are even.`, gotBack: (name: string) => `Written down: ${name} paid you back.`,
		out: 'Out of your pocket', in: 'Into your pocket', settlesYours: 'Settles your part', settlesPart: (name: string) => `Settles ${name}’s part`,

		tick: (title: string) => `Tick: ${title}`, tickCost: (title: string) => `Tick and write what it cost: ${title}`, ticked: (title: string) => `${title} is ticked.`,
		someDay: 'Some day', anyone: 'anyone', weekly: 'every week', monthly: 'every month',
		notShared: 'You don’t share this one', afterPayday: 'About, after payday', setAside: 'About, set aside for you',
		aboutFor: (names: string | null, mode: SplitMode) => `About, for ${names ?? 'everyone'}${mode === 'even' ? '' : mode === 'parts' ? ', by parts' : ', exact amounts'}`,

		doneIn: (month: string) => `Done in ${month}`, month: 'Month', nothingDone: (month: string) => `Nothing was finished in ${month}.`,
		undo: (title: string) => `Undo: ${title}`, undone: 'The payback is undone.', openAgain: (title: string) => `${title} is open again.`,
		changedBy: (name: string) => `changed by ${name}`, paidBackLine: (from: string, to: string) => `${from} paid ${to} back`,
		between: 'Between the two of them', yourPart: 'Your part', notYours: 'Not yours', youPaid: (amount: number) => `you paid ${digits(amount)}`, paid: (name: string) => `${name} paid`,
		paidBack: 'Paid back', allFor: (name: string) => `All for ${name}`,
		cameIn: 'came in', youSpent: 'you spent', onlyYours: 'only on your sheet',
		remove: 'Remove', removeOne: (title: string) => `Remove ${title}`, removed: (title: string) => `${title} is gone from your sheet.`,

		where: (month: string) => `Where your money went in ${month}`, nothingSpent: 'Nothing spent in this month.',
		spent: (amount: number) => `Your part of shared costs and your own spending, ${digits(amount)} in all. Paying someone back is not spending.`,
		sheets: 'Sheets'
	},

	line: {
		cost: 'What did it cost?', line: (no: number) => `Line ${no}`, new: 'New line',
		what: 'What needs doing?', who: 'Who does it?', anyone: 'Anyone', due: 'Due', repeats: 'Comes back', once: 'Only once', weekly: 'Every week', monthly: 'Every month',
		itCost: 'It cost (Rp)', about: 'Costs about (Rp)', wasFree: 'Leave empty if it was free.', isFree: 'Leave empty if it’s free.', paidBy: 'Who paid?', doneOn: 'Done on',
		shares: 'Who shares it?', how: 'How to split it', modes: { even: 'Evenly', parts: 'By parts', exact: 'Exact amounts' } as Record<SplitMode, string>,
		partsFor: (name: string) => `Parts for ${name}`, amountFor: (name: string) => `Amount for ${name}`,
		pickOne: 'Pick at least one person.', whole: 'Write the cost as a whole amount, such as 286,000 or 286k.',
		left: (amount: number) => (amount > 0 ? `${digits(amount)} still to divide.` : `${digits(-amount)} too much.`), addsUp: (amount: number) => `Adds up to ${digits(amount)}.`,
		tickOff: 'Tick it off', save: 'Save changes', add: 'Put it on the list',
		delete: 'Delete', sure: (no: number) => `Yes, delete line ${no}`, keep: 'Keep it',
		deleted: (title: string) => `${title} is deleted.`, saved: (title: string) => `${title} is saved.`, added: (title: string) => `${title} is on the list.`,
		through: (title: string, mine: number) => `${title} is ticked and went through to Money and Split. Your part is ${digits(mine)}.`
	},

	pocket: {
		title: 'Your own money', hint: 'Only you can see this. It never reaches the white or the yellow sheet.', done: 'Written on your pink sheet. Nobody else sees it.',
		way: 'In or out', out: 'Money out', in: 'Money in', from: 'Where did it come from?', for: 'What was it for?', amount: 'Amount (Rp)', day: 'Day', write: 'Write it down'
	},

	people: {
		title: (house: string) => `People in ${house}`, who: (house: string) => `Who lives in ${house}`,
		even: 'Even', gets: (amount: number) => `Gets ${digits(amount)} back`, owes: (amount: number) => `Owes ${digits(amount)}`,
		leaves: (name: string) => `${name} moves out`, new: 'Someone new moves in', name: 'Their name', add: 'Add to the house',
		hint: 'Someone can move out once they’re even. Their old lines stay, so nobody else’s sums change.', gone: (names: string) => `Moved out: ${names}`
	},

	lost: {
		title: 'Page not found', heading: 'This page isn’t in the pad', text: 'The address may be mistyped, or the page was never there.', back: 'Open your house',
		broken: 'Something went wrong', server: 'Something went wrong on our side. Nothing you wrote was half-saved.', page: 'This page stopped working. Your saved lines are safe. Reload the page to go on.',
		notSaved: 'Something went wrong on our side. Nothing was saved. Try again in a minute.', offline: 'That didn’t arrive. Check your connection and try again.'
	},

	// What the server says when something can't be done.
	no: {
		amount: 'Write a whole amount, such as 286,000 or 286k.', visits: 'You have opened many demo houses in the last hour. Try again a little later.',
		lineGone: 'That line isn’t on the list any more.', lineChanged: 'Someone changed this line while you had it open. Close it and look again.', full: 'This pad is full. The demo stops at 1,000 lines.',
		title: 'Write what needs doing.', longTitle: 'Keep it under 80 characters.', kind: 'Pick a kind of cost from the list.', date: 'That date doesn’t exist.', future: 'That day hasn’t come yet.',
		repeats: 'Pick how often it repeats.', firstDate: 'A line that repeats needs a first date.', doer: 'Pick someone who lives here.', mode: 'Pick a way to split it.', cost: 'Write the cost as a whole amount, such as 286,000.',
		sharers: 'Pick people who live here.', nobody: 'Pick at least one person to share it with.', parts: 'Parts are whole numbers from 1 to 99.', exact: 'Give everyone who shares it an amount, or untick them.', paidBy: 'Pick who paid.',
		sum: 'The amounts don’t add up to the total.', payback: 'A payback can only be undone.', alreadyTicked: 'This line is already ticked.', costFirst: 'Say what it cost first.',
		undoTwo: 'Only the two people involved can undo this payback.', tickTwo: 'Only the two people involved can tick this.', owedChanged: 'What is owed has changed since you opened this page. Check the new amount.',
		pocketTitle: 'Write what it was, in at most 80 characters.', pocketAmount: 'Write a whole amount, such as 45,000.', way: 'Pick money in or money out.', pocketDay: 'Pick today or an earlier day.', pocketFull: 'The demo stops at 500 private lines.', pocketGone: 'That line is already gone.',
		payday: 'Pick a day from 1 to 31.', name: 'Write a name of at most 30 characters.', sameName: (name: string) => `There is already a ${name} here.`, room: (n: number) => `A house has room for ${n} people.`, tooMany: 'Too many people have come and gone in this demo.',
		stranger: 'That person doesn’t live here.', yourself: 'You can’t move yourself out.',
		owes: (name: string, amount: number) => `${name} still owes ${digits(amount)}. Settle up first.`, gets: (name: string, amount: number) => `${name} still gets ${digits(amount)} back. Settle up first.`,
		shares: (name: string, n: number) => `${name} still shares ${n === 1 ? 'an open line' : `${n} open lines`}. Take them off first.`
	}
};
export type Words = typeof en;
