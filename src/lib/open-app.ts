import { APP_STORE_ID, PLAY_PACKAGE } from './blog-cta.ts';
import type { GoDevice } from './go.ts';

/**
 * buzbo.com/app/open: the "Open Buzbo" button in emails. Mail apps drop a
 * buzbo:// link, so the button is https and this page tries the app scheme,
 * then sends a phone without the app to its store. go.buzbo.com/open as a
 * universal link waits for an app release (owner, 2026-12-04).
 */
export const APP_SCHEME_URL = 'buzbo://';

export interface OpenAppStores {
	appStore: string;
	googlePlay: string;
	/** Where a phone goes when the app did not open; null on a computer. */
	fallback: string | null;
}

/** "receipt" from ?from=receipt, kept short and plain; anything else is just "email". */
function sourceTag(from: string | null): string {
	return from && /^[a-z0-9-]{1,30}$/.test(from) ? `email-${from}` : 'email';
}

export function openAppStores(device: GoDevice, from: string | null): OpenAppStores {
	const tag = sourceTag(from);
	const apple = new URL(`https://apps.apple.com/app/apple-store/id${APP_STORE_ID}`);
	apple.searchParams.set('ct', tag);
	apple.searchParams.set('mt', '8');
	const play = new URL('https://play.google.com/store/apps/details');
	play.searchParams.set('id', PLAY_PACKAGE);
	play.searchParams.set('referrer', new URLSearchParams({ utm_source: 'buzbo_email', utm_medium: 'email', utm_campaign: tag }).toString());
	const fallback = device === 'ios' ? apple.href : device === 'android' ? play.href : null;
	return { appStore: apple.href, googlePlay: play.href, fallback };
}
