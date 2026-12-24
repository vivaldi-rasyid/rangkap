// All money is whole rupiah. There are no fractions anywhere, so nothing can be lost in one.

export const MAX_AMOUNT = 1_000_000_000_000;

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 286000 becomes "286,000". Uses a real minus sign, which lines up with the figures. */
export const digits = (amount: number) => plain.format(amount).replace('-', '\u2212');
export const rupiah = (amount: number) => (amount < 0 ? '\u2212' : '') + 'Rp' + plain.format(Math.abs(amount));

/**
 * Reads what people type: 286000, 286,000, 286.000, Rp 286.000 or 286k.
 * Returns null for anything that could mean two things, such as 286.5 or 28,60.
 */
export function parseAmount(text: string): number | null {
	const m = /^\s*(?:rp\.?\s*)?(\d{1,3}(?:([.,])\d{3}(?:\2\d{3})*)?|\d+)\s*(k)?\s*$/i.exec(text);
	if (!m) return null;
	const amount = Number(m[1]!.replace(/[.,]/g, '')) * (m[3] ? 1000 : 1);
	return amount <= MAX_AMOUNT ? amount : null;
}
