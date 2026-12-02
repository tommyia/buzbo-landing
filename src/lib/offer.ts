// The personal offer page's data, read from buzbo-be on the server
// (GET /api/offers/page/:token). The token is the person's only credential.

export interface OfferView {
  /** 'expired': the code no longer works, so the page hides it. */
  state: 'open' | 'expired';
  firstName: string | null;
  tierName: string;
  offerPriceCents: number;
  fullPriceCents: number;
  /** What the discount saves over all the discounted periods. */
  savingCents: number;
  percentOff: number;
  currency: string;
  periods: number;
  billingPeriod: 'week' | 'month';
  lastValidDay: string;
  code: string | null;
  redeemUrl: string | null;
}

export type OfferResult = { kind: 'found'; offer: OfferView } | { kind: 'unknown' } | { kind: 'unavailable' };

/** The shape buzbo-be hands out (migration 101). Anything else is not sent. */
export const OFFER_TOKEN = /^[0-9a-f]{32}$/;

/**
 * buzbo.com/offer/preview: the page with a sample offer (Premium at €19.99)
 * for the team to look at (owner, 2026-12-02). No real code, no tracking.
 */
export const PREVIEW_TOKEN = 'preview';
export const PREVIEW_OFFER: OfferView = {
  state: 'open',
  firstName: 'Alex',
  tierName: 'Premium',
  offerPriceCents: 1999,
  fullPriceCents: 3899,
  savingCents: 5700,
  percentOff: 49,
  currency: 'EUR',
  periods: 3,
  billingPeriod: 'month',
  lastValidDay: '1 January 2027',
  code: 'SAMPLECODE',
  redeemUrl: null,
};

export async function fetchOffer(api: string, token: string, fetchImpl: typeof fetch = fetch): Promise<OfferResult> {
  if (token === PREVIEW_TOKEN) return { kind: 'found', offer: PREVIEW_OFFER };
  if (!OFFER_TOKEN.test(token)) return { kind: 'unknown' };
  try {
    const response = await fetchImpl(`${api}/api/offers/page/${token}`);
    if (response.status === 404) return { kind: 'unknown' };
    if (!response.ok) return { kind: 'unavailable' };
    const body = (await response.json()) as { data: OfferView | null };
    return body.data ? { kind: 'found', offer: body.data } : { kind: 'unavailable' };
  } catch (error) {
    console.error('offer: could not read offer', error);
    return { kind: 'unavailable' };
  }
}

/** €19,99: the same style as the offer email. `whole` drops ,00 (a saving of €27). */
export function formatMoney(cents: number, currency: string, { whole = false } = {}): string {
  const symbol = currency === 'EUR' ? '€' : `${currency} `;
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  if (whole && rest === 0) return `${symbol}${euros}`;
  return `${symbol}${euros},${String(rest).padStart(2, '0')}`;
}

/**
 * What the tier on offer gives. Offers moved from Plus to Premium on
 * 2026-12-02 (owner). buzbo-event's offerBenefits lists the same for the email.
 */
export function offerPerks(tierName: string): string[] {
  return /premium/i.test(tierName)
    ? [
        'Unlimited profiles every day',
        'See who wants to connect with you',
        'Why you match, for every profile',
        "See who's going to an event",
        'One free event a month',
        'Travel mode: meet people in another city',
        'Incognito: seen only by your Connections',
        'Direct LinkedIn access',
        'Backtrack: undo a skip',
        'Filter by skills',
      ]
    : ['See more people every day, beyond the free 10', 'Go back to someone you skipped'];
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  city: string;
}

/**
 * Real members' words for the offer page, each with their permission. Empty
 * hides the section: made-up reviews must never reach a live offer (EU unfair
 * commercial practices rules). Add here once the team has real ones.
 */
export const OFFER_TESTIMONIALS: Testimonial[] = [];

/** For /offer/preview only, shown labelled as samples (owner, 2026-12-02). */
export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  { quote: 'I met my co-founder at a Buzbo event two weeks after joining.', name: 'Sample member', role: 'Founder', city: 'Rotterdam' },
  { quote: 'Travel mode lined up three coffees before I even landed in Amsterdam.', name: 'Sample member', role: 'Product designer', city: 'Utrecht' },
  { quote: 'Seeing who wants to connect saves me so much time.', name: 'Sample member', role: 'Recruiter', city: 'The Hague' },
];
