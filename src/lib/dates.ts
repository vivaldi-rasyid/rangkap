// Days are plain text, "2026-12-24". A due date is a day on the wall calendar, not a moment in time.

export type Repeat = 'none' | 'weekly' | 'monthly';

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);

export const dayIn = (timeZone: string, now = new Date()) =>
	new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export function isDay(day: string): boolean {
	if (!/^20\d\d-\d\d-\d\d$/.test(day)) return false;
	const date = utc(day);
	return !Number.isNaN(date.getTime()) && text(date) === day;
}

export function addDays(day: string, n: number): string {
	const d = utc(day);
	d.setUTCDate(d.getUTCDate() + n);
	return text(d);
}

export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);
export const monthOf = (day: string) => day.slice(0, 7);

export function addMonths(month: string, n: number): string {
	const [y, m] = month.split('-').map(Number) as [number, number];
	return text(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
}

/** That day of the month, or the last day if the month is shorter. */
export function dayInMonth(month: string, dayOfMonth: number): string {
	const [y, m] = month.split('-').map(Number) as [number, number];
	const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
	return `${month}-${String(Math.min(dayOfMonth, last)).padStart(2, '0')}`;
}

/** The next time after `due`. `anchor` is the day of the month it started on, so the 31st comes back after February. */
export function nextDue(due: string, repeat: Repeat, anchor: number): string | null {
	if (repeat === 'weekly') return addDays(due, 7);
	if (repeat === 'monthly') return dayInMonth(addMonths(monthOf(due), 1), anchor);
	return null;
}

/** The first payday on or after `today`. */
export function nextPayday(today: string, dayOfMonth: number): string {
	const day = dayInMonth(monthOf(today), dayOfMonth);
	return day >= today ? day : dayInMonth(addMonths(monthOf(today), 1), dayOfMonth);
}

const format = (options: Intl.DateTimeFormatOptions) => {
	const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options });
	return (day: string) => f.format(utc(day));
};
export const shortDay = format({ day: 'numeric', month: 'short' });
const weekday = format({ weekday: 'long' });
const monthYear = format({ month: 'long', year: 'numeric' });
export const monthName = (month: string) => monthYear(`${month}-01`);

export function dueText(due: string, today: string): string {
	const n = daysBetween(today, due);
	if (n < -1) return `${shortDay(due)}, ${-n} days overdue`;
	if (n === -1) return 'Yesterday, overdue';
	if (n === 0) return 'Today';
	if (n === 1) return 'Tomorrow';
	return n < 7 ? weekday(due) : shortDay(due);
}
