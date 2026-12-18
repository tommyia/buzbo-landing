import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import { perkIcon } from './offer-icons.ts';
import { fetchOffer, formatMoney, grantedDay, offerEndedNote, LOAD_FAILED_NOTE, offerPaymentOptions, readPayment, startCheckout, OFFER_TESTIMONIALS, offerPerks, PREVIEW_TOKEN, PREVIEW_WEB_TOKEN, isPreviewToken, type OfferView } from './offer.ts';

const VIEW: OfferView = {
  state: 'open',
  firstName: 'Ana',
  tierName: 'Plus',
  offerPriceCents: 1999,
  fullPriceCents: 2899,
  savingCents: 2700,
  percentOff: 31,
  currency: 'EUR',
  periods: 3,
  billingPeriod: 'month',
  lastValidDay: '22 December 2026',
  code: 'AB12CD34',
  redeemUrl: 'https://apps.apple.com/redeem?ctx=offercodes&id=6791552258&code=AB12CD34',
  platform: 'ios',
  amountCents: null,
};
const TOKEN = 'a'.repeat(32);

const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('formatMoney', () => {
  it('writes euros with a comma, as the offer email does', () => {
    assert.equal(formatMoney(1999, 'EUR'), '€19,99');
  });
  it('drops ,00 on a whole amount when asked', () => {
    assert.equal(formatMoney(2700, 'EUR', { whole: true }), '€27');
    assert.equal(formatMoney(1950, 'EUR', { whole: true }), '€19,50');
  });
});

describe('fetchOffer', () => {
  it('reads the offer behind a token', async () => {
    assert.deepEqual(await fetchOffer('https://api.test', TOKEN, answer(200, { data: VIEW })), { kind: 'found', offer: VIEW });
  });
  it('never sends a token that is not one', async () => {
    let called = false;
    const spy = (async () => {
      called = true;
      return new Response('{}');
    }) as unknown as typeof fetch;
    assert.deepEqual(await fetchOffer('https://api.test', '../x', spy), { kind: 'unknown' });
    assert.equal(called, false);
  });
  it('a 404 is no such offer; anything else that fails is unavailable', async () => {
    assert.deepEqual(await fetchOffer('https://api.test', TOKEN, answer(404, {})), { kind: 'unknown' });
    assert.deepEqual(await fetchOffer('https://api.test', TOKEN, answer(502, {})), { kind: 'unavailable' });
  });
});

describe('offer preview', () => {
  it('the preview token reads a sample offer without asking buzbo-be', async () => {
    let called = false;
    const spy = (async () => {
      called = true;
      return new Response('{}');
    }) as unknown as typeof fetch;
    const result = await fetchOffer('https://api.test', PREVIEW_TOKEN, spy);
    assert.equal(called, false);
    assert.equal(result.kind, 'found');
    assert.equal(result.kind === 'found' && result.offer.code, 'SAMPLECODE');
  });
  it('the web preview reads a sample web offer: paid once, no code, no buzbo-be', async () => {
    let called = false;
    const spy = (async () => {
      called = true;
      return new Response('{}');
    }) as unknown as typeof fetch;
    const result = await fetchOffer('https://api.test', PREVIEW_WEB_TOKEN, spy);
    assert.equal(called, false);
    assert.ok(result.kind === 'found');
    assert.equal(result.offer.platform, 'web');
    assert.equal(result.offer.code, null);
    assert.equal(result.offer.amountCents, 5997);
  });
  it('isPreviewToken knows both preview tokens and nothing else', () => {
    assert.equal(isPreviewToken(PREVIEW_TOKEN), true);
    assert.equal(isPreviewToken(PREVIEW_WEB_TOKEN), true);
    assert.equal(isPreviewToken('0123456789abcdef0123456789abcdef'), false);
  });
});

describe('offerPerks', () => {
  it('lists Premium perks for Premium, Plus perks otherwise', () => {
    assert.match(offerPerks('Premium').join(' '), /Travel mode/);
    assert.equal(offerPerks('Premium').length, 10);
    assert.match(offerPerks('Plus').join(' '), /someone you skipped/);
  });
  it('the preview shows a Premium offer at €19,99', async () => {
    const result = await fetchOffer('https://api.test', PREVIEW_TOKEN);
    assert.ok(result.kind === 'found');
    assert.equal(result.offer.tierName, 'Premium');
    assert.equal(result.offer.offerPriceCents, 1999);
    assert.equal(result.offer.fullPriceCents, 3899);
  });
});

describe('testimonials', () => {
  it('no made-up testimonial reaches a live offer', () => {
    assert.ok(OFFER_TESTIMONIALS.every((t) => !/sample/i.test(t.name)));
  });
});

describe('perk icons', () => {
  it('every Premium and Plus perk has its own icon', () => {
    const premium = offerPerks('Premium').map(perkIcon);
    assert.ok(premium.every(Boolean));
    assert.equal(new Set(premium).size, premium.length);
    assert.ok(offerPerks('Plus').every((p) => perkIcon(p)));
  });
});

describe('startCheckout', () => {
  const SECRET = { intent_id: 'int_1', client_secret: 'cs_1', currency: 'EUR', env: 'demo' };
  it('posts the consent and maps the answer', async () => {
    let seen: { url: string; init?: RequestInit } | null = null;
    const spy = (async (url: string, init?: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ data: SECRET }), { status: 200 });
    }) as unknown as typeof fetch;
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, spy), { kind: 'ok', answer: SECRET });
    assert.equal(seen!.url, `https://api.test/api/offers/page/${TOKEN}/checkout`);
    assert.equal(seen!.init?.method, 'POST');
    assert.deepEqual(JSON.parse(String(seen!.init?.body)), { consent: true });
  });
  it('never sends a token that is not one', async () => {
    let called = false;
    const spy = (async () => {
      called = true;
      return new Response('{}');
    }) as unknown as typeof fetch;
    assert.deepEqual(await startCheckout('https://api.test', '../x', spy), { kind: 'refused', code: 'unknown', message: 'This offer could not be found.' });
    assert.equal(called, false);
  });
  it('hands on the refusal buzbo-be gives', async () => {
    const body = { error: { code: 'already_premium', message: 'You already have Premium.' } };
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, answer(409, body)), {
      kind: 'refused',
      code: 'already_premium',
      message: 'You already have Premium.',
    });
  });
  it('shows buzbo-be wording on a 5xx that carries it', async () => {
    const body = { error: { code: 'payment_processing', message: 'Your payment is still processing.' } };
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, answer(503, body)), {
      kind: 'refused',
      code: 'payment_processing',
      message: 'Your payment is still processing.',
    });
  });
  it('a 502 with no body is unavailable', async () => {
    const empty = (async () => new Response('', { status: 502 })) as unknown as typeof fetch;
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, empty), { kind: 'unavailable' });
  });
  it('an answer that is not usable is unavailable', async () => {
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, answer(503, {})), { kind: 'unavailable' });
    assert.deepEqual(await startCheckout('https://api.test', TOKEN, answer(200, { data: { intent_id: 'x' } })), { kind: 'unavailable' });
  });
});

describe('readPayment', () => {
  it('maps paid with the day Premium lasts to', async () => {
    const result = await readPayment('https://api.test', TOKEN, answer(200, { data: { status: 'paid', granted_until: '2027-03-15T10:00:00.000Z' } }));
    assert.deepEqual(result, { kind: 'paid', grantedUntil: '2027-03-15T10:00:00.000Z' });
  });
  it('maps pending, failed and refunded', async () => {
    for (const status of ['pending', 'failed', 'refunded']) {
      assert.deepEqual(await readPayment('https://api.test', TOKEN, answer(200, { data: { status, granted_until: null } })), { kind: status });
    }
  });
  it('a 404 is no payment; other failures are unavailable', async () => {
    assert.deepEqual(await readPayment('https://api.test', TOKEN, answer(404, {})), { kind: 'none' });
    assert.deepEqual(await readPayment('https://api.test', TOKEN, answer(500, {})), { kind: 'unavailable' });
  });
  it('never asks for a token that is not one', async () => {
    assert.deepEqual(await readPayment('https://api.test', '../x'), { kind: 'none' });
  });
});

describe('offerPaymentOptions and grantedDay', () => {
  it('comes back to this page with ?paid=1', () => {
    const o = offerPaymentOptions({ intent_id: 'i', client_secret: 's', currency: 'EUR', env: 'demo' }, 'https://buzbo.com/offer/x');
    assert.equal(o.successUrl, 'https://buzbo.com/offer/x?paid=1');
    assert.equal(o.cancelUrl, 'https://buzbo.com/offer/x');
    assert.equal('country_code' in o, false);
  });
  it('names the day in Amsterdam time', () => {
    assert.equal(grantedDay('2027-03-15T10:00:00.000Z'), '15 March 2027');
    assert.equal(grantedDay('2027-03-15T23:30:00.000Z'), '16 March 2027');
  });
});

describe('offer page copy (2026-12-02)', () => {
  it('a web offer ended without mentioning a code', () => {
    const note = offerEndedNote(true, '15 March 2027');
    assert.match(note, /^This offer ended on 15 March 2027\. /);
    assert.ok(!/code/i.test(note));
  });
  it('an iOS offer ended keeps the code wording', () => {
    assert.match(offerEndedNote(false, '15 March 2027'), /^The code worked until 15 March 2027\. Buzbo stays free to use/);
  });
  it('the could-not-load note fits both platforms', () => {
    assert.equal(LOAD_FAILED_NOTE, 'Please try again in a minute. Your offer link is in the email we sent you.');
    assert.ok(!/code/i.test(LOAD_FAILED_NOTE));
  });
});
