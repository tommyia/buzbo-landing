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

export async function fetchOffer(api: string, token: string, fetchImpl: typeof fetch = fetch): Promise<OfferResult> {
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
