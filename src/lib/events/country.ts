/** Where "All events" on a detail page goes: the list that shows this event (GB under ?country=uk). */
export function allEventsHref(country: string | null | undefined, siteList: string): string {
  return country === 'GB' ? `${siteList}?country=uk` : siteList;
}
