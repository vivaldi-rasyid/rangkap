import type { Lang } from '../lang.ts';
import { en, type Words } from './en.ts';
import { id } from './id.ts';

export type { Words };
export const words: Record<Lang, Words> = { en, id };
