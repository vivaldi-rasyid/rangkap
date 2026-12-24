import { enhance } from '$app/forms';
import { tick } from 'svelte';

export type Failure = { message: string; field?: string } | null;

/** Sends a form without leaving the page. `busy` runs before and after, so a button can't be pressed twice. */
export function send(on: { busy?: (busy: boolean) => void; done?: () => void; failed?: (failure: Failure) => void }) {
	return enhance(() => {
		const held = document.activeElement;
		on.busy?.(true);
		on.failed?.(null);
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				on.failed?.(result.data as Failure);
				// Someone else was first, so show what is true now.
				if (result.status === 409 || result.status === 404) await update({ reset: false, refreshAll: true });
			} else if (result.type === 'error') {
				on.failed?.({ message: result.status && result.status >= 500 ? 'Something went wrong on our side. Nothing was saved. Try again in a minute.' : 'That didn’t arrive. Check your connection and try again.' });
			} else {
				await update({ reset: false });
				if (result.type === 'success') on.done?.();
			}
			on.busy?.(false);
			// A button that was switched off while sending has lost the keyboard focus. Give it back.
			await tick();
			if (held instanceof HTMLElement && held.isConnected && document.activeElement === document.body) held.focus({ preventScroll: true });
		};
	});
}
