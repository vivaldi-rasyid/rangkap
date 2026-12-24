export const categories = { home: 'Home', food: 'Food', bills: 'Bills', transport: 'Transport', fun: 'Fun', other: 'Other' } as const;
export type Category = keyof typeof categories;
export const isCategory = (value: string): value is Category => Object.hasOwn(categories, value);
