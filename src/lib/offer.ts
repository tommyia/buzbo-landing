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
  /** 'ios': an App Store offer code. 'web': a one-off payment on this site. */
  platform: 'ios' | 'web';
  /** Web only: what is paid once, in cents (price x periods). */
  amountCents: number | null;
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
  platform: 'ios',
  amountCents: null,
};

/**
 * buzbo.com/offer/preview-web: the same sample as a web offer, paid once on
 * Airwallex for all the periods (owner, 2026-12-18). Test sends of a web offer
 * email link here. The Pay button does nothing.
 */
export const PREVIEW_WEB_TOKEN = 'preview-web';
export const PREVIEW_WEB_OFFER: OfferView = {
  ...PREVIEW_OFFER,
  code: null,
  platform: 'web',
  amountCents: PREVIEW_OFFER.offerPriceCents * PREVIEW_OFFER.periods,
};

export const isPreviewToken = (token: string): boolean => token === PREVIEW_TOKEN || token === PREVIEW_WEB_TOKEN;

export async function fetchOffer(api: string, token: string, fetchImpl: typeof fetch = fetch): Promise<OfferResult> {
  if (token === PREVIEW_TOKEN) return { kind: 'found', offer: PREVIEW_OFFER };
  if (token === PREVIEW_WEB_TOKEN) return { kind: 'found', offer: PREVIEW_WEB_OFFER };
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

/** What buzbo-be hands to Airwallex's hosted payment page. */
export interface CheckoutAnswer {
  intent_id: string;
  client_secret: string;
  currency: string;
  env: string;
}

export type CheckoutResult =
  | { kind: 'ok'; answer: CheckoutAnswer }
  | { kind: 'refused'; code: string; message: string }
  | { kind: 'unavailable' };

/** Asks buzbo-be to open the payment; the consent line sits under the Pay button (owner, 2026-12-03: no checkbox). */
export async function startCheckout(api: string, token: string, fetchImpl: typeof fetch = fetch): Promise<CheckoutResult> {
  if (!OFFER_TOKEN.test(token)) return { kind: 'refused', code: 'unknown', message: 'This offer could not be found.' };
  try {
    const response = await fetchImpl(`${api}/api/offers/page/${token}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consent: true }),
    });
    const body = (await response.json().catch(() => null)) as {
      data?: Partial<CheckoutAnswer> | null;
      error?: { code?: string; message?: string } | null;
    } | null;
    if (response.ok) {
      const d = body?.data;
      if (d?.intent_id && d.client_secret && d.currency && d.env) {
        return { kind: 'ok', answer: { intent_id: d.intent_id, client_secret: d.client_secret, currency: d.currency, env: d.env } };
      }
      return { kind: 'unavailable' };
    }
    // buzbo-be's own wording wins, also on a 5xx (payment_processing is a 503).
    if (body?.error?.code && body.error.message) {
      return { kind: 'refused', code: body.error.code, message: body.error.message };
    }
    if (response.status >= 400 && response.status < 500) {
      return { kind: 'refused', code: 'refused', message: 'We could not start the payment. Try again in a moment.' };
    }
    return { kind: 'unavailable' };
  } catch (error) {
    console.error('offer: could not start checkout', error);
    return { kind: 'unavailable' };
  }
}

export type PaymentResult =
  | { kind: 'paid'; grantedUntil: string }
  | { kind: 'pending' | 'failed' | 'refunded' | 'none' | 'unavailable' };

/** The state of this offer's payment. buzbo-be also settles a pending one on this call. */
export async function readPayment(api: string, token: string, fetchImpl: typeof fetch = fetch): Promise<PaymentResult> {
  if (!OFFER_TOKEN.test(token)) return { kind: 'none' };
  try {
    const response = await fetchImpl(`${api}/api/offers/page/${token}/payment`);
    if (response.status === 404) return { kind: 'none' };
    if (!response.ok) return { kind: 'unavailable' };
    const body = (await response.json()) as { data?: { status?: string; granted_until?: string | null } | null };
    const status = body.data?.status;
    if (status === 'paid' && body.data?.granted_until) return { kind: 'paid', grantedUntil: body.data.granted_until };
    if (status === 'pending' || status === 'failed' || status === 'refunded') return { kind: status };
    return { kind: 'unavailable' };
  } catch (error) {
    console.error('offer: could not read payment', error);
    return { kind: 'unavailable' };
  }
}

/** "15 March 2027" in Amsterdam time, from the instant Premium lasts to. */
export function grantedDay(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date(iso));
}

/** What Airwallex's hosted page needs (same shape as the tickets'), coming back to ?paid=1. */
export function offerPaymentOptions(answer: CheckoutAnswer, here: string): Record<string, unknown> {
  return {
    env: answer.env,
    mode: 'payment',
    intent_id: answer.intent_id,
    client_secret: answer.client_secret,
    currency: answer.currency,
    // No country_code: Airwallex takes the buyer's location (see events/checkout.ts).
    successUrl: `${here}?paid=1`,
    cancelUrl: here,
    applePayRequestOptions: { countryCode: 'NL' },
    googlePayRequestOptions: { countryCode: 'NL' },
  };
}

/** The consent line stored with the payment; buzbo-be keeps this exact wording. The page shows it with the Terms linked. */
export const CONSENT_TEXT = 'By paying, you agree to our Terms & Conditions (buzbo.com/app/tnc).';

const AFTER_END = 'Buzbo stays free to use, and you can still see the plans in the app under Your membership.';

/** The ended state's note. A web buyer never had a code, so a web offer does not mention one. */
export function offerEndedNote(isWeb: boolean, lastValidDay: string): string {
  return isWeb ? `This offer ended on ${lastValidDay}. ${AFTER_END}` : `The code worked until ${lastValidDay}. ${AFTER_END}`;
}

/** The could-not-load state has no offer to tell web from iOS, so its note fits both. */
export const LOAD_FAILED_NOTE = 'Please try again in a minute. Your offer link is in the email we sent you.';
