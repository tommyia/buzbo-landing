import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allEventsHref } from './country.ts';

test('a UK event sends "All events" to the UK list', () => {
  assert.equal(allEventsHref('GB', '/events'), '/events?country=uk');
});

test('any other event keeps this site\'s list', () => {
  assert.equal(allEventsHref('NL', '/events'), '/events');
  assert.equal(allEventsHref(undefined, '/events'), '/events');
});
