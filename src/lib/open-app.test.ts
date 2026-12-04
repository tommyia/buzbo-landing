import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APP_SCHEME_URL, openAppStores } from './open-app.ts';

describe('open the app', () => {
	it('opens the app by its scheme', () => {
		assert.equal(APP_SCHEME_URL, 'buzbo://');
	});
	it('falls back to the store the phone installs from, tagged as an email', () => {
		const ios = openAppStores('ios', 'receipt');
		assert.equal(ios.fallback, ios.appStore);
		assert.equal(new URL(ios.appStore).hostname, 'apps.apple.com');
		assert.equal(new URL(ios.appStore).searchParams.get('ct'), 'email-receipt');
		const android = openAppStores('android', 'receipt');
		assert.equal(android.fallback, android.googlePlay);
		assert.match(new URL(android.googlePlay).searchParams.get('referrer') ?? '', /utm_source=buzbo_email/);
	});
	it('a computer has no fallback: it sees both stores', () => {
		assert.equal(openAppStores('desktop', null).fallback, null);
	});
	it('keeps only a short, plain source tag', () => {
		assert.equal(new URL(openAppStores('ios', '<script>').appStore).searchParams.get('ct'), 'email');
	});
});
