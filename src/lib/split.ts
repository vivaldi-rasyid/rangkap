// Dividing a bill, and settling up. Pure functions: the browser previews with them and the server decides with them.

export type SplitMode = 'even' | 'parts' | 'exact';
export type Portion = { id: string; weight: number };
export type Share = { id: string; amount: number };

export const MAX_WEIGHT = 99;
export const MAX_PEOPLE = 10;

/**
 * Divides a whole amount by weight, so that the shares add up to exactly the total.
 *
 * Everyone gets their part rounded down. The few rupiah left over go one each to whoever lost most in the rounding.
 * When that is a tie, `turn` decides who is first, so it isn't always the same person who pays the extra rupiah.
 */
export function divide(total: number, portions: Portion[], turn = 0): Share[] {
	const weights = portions.reduce((sum, p) => sum + p.weight, 0);
	if (weights <= 0) return [];
	const n = portions.length;
	const parts = portions.map((p, i) => {
		const exact = BigInt(total) * BigInt(p.weight);
		return { id: p.id, amount: Number(exact / BigInt(weights)), lost: Number(exact % BigInt(weights)), order: (((i - turn) % n) + n) % n };
	});
	let left = total - parts.reduce((sum, p) => sum + p.amount, 0);
	for (const p of [...parts].sort((a, b) => b.lost - a.lost || a.order - b.order)) {
		if (left-- <= 0) break;
		p.amount++;
	}
	return parts.map(({ id, amount }) => ({ id, amount }));
}

/** The shares for a line, or null if exact amounts don't add up to the total. */
export function sharesFor(mode: SplitMode, total: number, people: { id: string; value: number }[], turn = 0): Share[] | null {
	if (mode === 'exact') {
		const shares = people.map((p) => ({ id: p.id, amount: p.value }));
		return shares.reduce((sum, s) => sum + s.amount, 0) === total ? shares : null;
	}
	return divide(total, people.map((p) => ({ id: p.id, weight: mode === 'even' ? 1 : p.value })), turn);
}

export type Transfer = { from: string; to: string; amount: number };

/**
 * The fewest payments that bring every balance to zero. A positive balance is money to get back.
 *
 * A group of k people whose balances cancel out needs k-1 payments at most. So the fewest payments come from cutting
 * the house into as many of those groups as possible, found by trying every subset. Ten people make 1024 subsets.
 */
export function settle(balances: Share[]): Transfer[] {
	const open = balances.filter((b) => b.amount !== 0).sort((a, b) => (a.id < b.id ? -1 : 1));
	if (open.reduce((sum, b) => sum + b.amount, 0) !== 0) throw new Error('Balances must add up to zero');
	const all = (1 << open.length) - 1;
	const sum = new Array<number>(all + 1).fill(0);
	const groups = new Array<number>(all + 1).fill(0);
	const last = new Array<number>(all + 1).fill(0); // who to take out to reach the best smaller set
	for (let set = 1; set <= all; set++) {
		let best = -1;
		for (let i = 0; i < open.length; i++) {
			if (!(set & (1 << i))) continue;
			const rest = set ^ (1 << i);
			sum[set] = sum[rest]! + open[i]!.amount;
			if (groups[rest]! > best) { best = groups[rest]!; last[set] = i; }
		}
		groups[set] = best + (sum[set] === 0 ? 1 : 0);
	}

	// Walk back from the full house. Whenever the people still left cancel out, those taken out are one group.
	const transfers: Transfer[] = [];
	let group: Share[] = [];
	for (let set = all; set; ) {
		const i = last[set]!;
		group.push({ ...open[i]! });
		set ^= 1 << i;
		if (sum[set] === 0) { transfers.push(...within(group)); group = []; }
	}
	return transfers;
}

function within(group: Share[]): Transfer[] {
	const bySize = (a: Share, b: Share) => Math.abs(b.amount) - Math.abs(a.amount) || (a.id < b.id ? -1 : 1);
	const owe = group.filter((g) => g.amount < 0).sort(bySize), get = group.filter((g) => g.amount > 0).sort(bySize);
	const out: Transfer[] = [];
	for (let i = 0, j = 0; i < owe.length && j < get.length; ) {
		const amount = Math.min(-owe[i]!.amount, get[j]!.amount);
		out.push({ from: owe[i]!.id, to: get[j]!.id, amount });
		owe[i]!.amount += amount;
		get[j]!.amount -= amount;
		if (owe[i]!.amount === 0) i++;
		if (get[j]!.amount === 0) j++;
	}
	return out;
}
