/** Something the person can understand and act on. Anything else that goes wrong is a bug, and is logged as one. */
export class Problem extends Error {
	readonly status: number;
	readonly field: string | undefined;
	constructor(message: string, field?: string, status = 400) {
		super(message);
		this.status = status;
		this.field = field;
	}
}
