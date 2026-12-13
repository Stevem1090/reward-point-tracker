import { assertEquals } from 'jsr:@std/assert';
import { hasNewCoreEventDetails, londonBoundary, londonDate, matchesSender, validSenderFilters } from '../_shared/schoolEventRules.ts';

Deno.test('monitors the requested schoolcomms domain case-insensitively', () => {
  assertEquals(matchesSender('Year3@SchoolComms.com', ['@schoolcomms.com']), true);
  assertEquals(matchesSender('other@example.com', ['@schoolcomms.com']), false);
});

Deno.test('supports exact sender addresses and rejects malformed filters', () => {
  assertEquals(matchesSender('office@school.example', ['office@school.example']), true);
  assertEquals(validSenderFilters(['not an email', '@schoolcomms.com']), ['@schoolcomms.com']);
});

const existing = { description: 'Bring a packed lunch.', category: 'Year 3', start_at: null, end_at: null, end_date: null };

Deno.test('an identical repeat with no new actions is skipped', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing }, 0), false);
});

Deno.test('new core information updates an existing event', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing, description: 'Bring a packed lunch and a water bottle.' }, 0), true);
});

Deno.test('a new required action updates an otherwise identical event', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing }, 1), true);
});

Deno.test('daily digest boundaries honour London winter and summer time', () => {
  assertEquals(londonBoundary('2026-12-13'), '2026-12-13T00:00:00.000Z');
  assertEquals(londonBoundary('2026-07-01'), '2026-06-30T23:00:00.000Z');
  assertEquals(londonBoundary('2026-07-01', true), '2026-07-01T23:00:00.000Z');
  assertEquals(londonDate(new Date('2026-07-01T23:30:00Z')), '2026-07-02');
});
