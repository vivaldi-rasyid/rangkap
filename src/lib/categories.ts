export const categories = ['home', 'food', 'bills', 'transport', 'fun', 'other'] as const;
export type Category = (typeof categories)[number];
export const isCategory = (value: string): value is Category => (categories as readonly string[]).includes(value);
