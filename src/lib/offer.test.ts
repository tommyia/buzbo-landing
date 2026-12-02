import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import { perkIcon } from './offer-icons.ts';
import { fetchOffer, formatMoney, OFFER_TESTIMONIALS, offerPerks, PREVIEW_TOKEN, type OfferView } from './offer.ts';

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
