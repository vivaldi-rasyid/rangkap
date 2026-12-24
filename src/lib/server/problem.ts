import { words, type Words } from '../words/index.ts';

type Say = (no: Words['no']) => string;

/** Something the person can understand and act on. Anything else that goes wrong is a bug, and is logged as one. */
export class Problem extends Error {
	readonly say: Say;
	readonly status: number;
	readonly field: string | undefined;
	constructor(say: Say, field?: string, status = 400) {
		super(say(words.en.no));
		this.say = say;
		this.status = status;
		this.field = field;
	}
}
