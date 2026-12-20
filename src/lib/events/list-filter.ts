// The events list's country filter. Pure.
//
// The list defaults to NL; ?country=uk shows the GB events.

export type ListCountry = 'NL' | 'GB';
export type ListPeriod = 'upcoming' | 'past';

/** The country the list shows for its ?country= value: GB for 'uk' or 'gb', NL for anything else. */
export function listCountry(param: string | null): ListCountry {
	const value = (param ?? '').trim().toLowerCase();
	return value === 'uk' || value === 'gb' ? 'GB' : 'NL';
}

/** A link to the list with both filters; the defaults (NL, upcoming) stay out of the address. */
export function eventsListHref(base: string, country: ListCountry, period: ListPeriod): string {
	const params = new URLSearchParams();
	if (country === 'GB') params.set('country', 'uk');
	if (period === 'past') params.set('period', 'past');
	const query = params.toString();
	return query ? `${base}?${query}` : base;
}
