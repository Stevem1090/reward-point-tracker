import { assertEquals } from 'jsr:@std/assert';
import { hasNewCoreEventDetails, isSameCapturedEvent, isUpdatedCapturedEvent, londonBoundary, londonDate, matchesSender, moreInformativeDescription, moveEventDateTime, validSenderFilters } from '../_shared/schoolEventRules.ts';
import { outlookNextPage, outlookSearchRequest } from './outlook.ts';

Deno.test('monitors the requested schoolcomms domain case-insensitively', () => {
  assertEquals(matchesSender('Year3@SchoolComms.com', ['@schoolcomms.com']), true);
  assertEquals(matchesSender('other@example.com', ['@schoolcomms.com']), false);
});

Deno.test('supports exact sender addresses and rejects malformed filters', () => {
  assertEquals(matchesSender('office@school.example', ['office@school.example']), true);
  assertEquals(validSenderFilters(['not an email', '@schoolcomms.com']), ['@schoolcomms.com']);
});

Deno.test('Outlook searches only monitored senders without scanning the general inbox', () => {
  const request = outlookSearchRequest(['@schoolcomms.com', 'office@school.example']);
  assertEquals(request.path, '/me/messages');
  assertEquals(request.query, {
    '$search': '"from:schoolcomms.com OR from:office@school.example"',
    '$top': 50,
    '$select': 'id,subject,from,receivedDateTime,webLink',
  });
  assertEquals('$filter' in request.query, false);
  assertEquals('$orderby' in request.query, false);
});

Deno.test('Outlook pagination stays on the read-only Graph messages endpoint', () => {
  const request = outlookNextPage('https://graph.microsoft.com/v1.0/me/messages?%24search=%22from%3Aschoolcomms.com%22&%24skip=50');
  assertEquals(request, {
    path: '/me/messages',
    query: { '$search': '"from:schoolcomms.com"', '$skip': '50' },
  });
  let rejected = false;
  try {
    outlookNextPage('https://example.com/v1.0/me/messages');
  } catch {
    rejected = true;
  }
  assertEquals(rejected, true);
  rejected = false;
  try {
    outlookNextPage('https://graph.microsoft.com/v1.0/me/sendMail');
  } catch {
    rejected = true;
  }
  assertEquals(rejected, true);
});

const existing = { description: 'Bring a packed lunch.', start_at: null, end_at: null, end_date: null };

Deno.test('an identical repeat with no new actions is skipped', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing }, 0), false);
});

Deno.test('new core information updates an existing event', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing, description: 'Bring a packed lunch and a water bottle.' }, 0), true);
});

Deno.test('a new required action updates an otherwise identical event', () => {
  assertEquals(hasNewCoreEventDetails(existing, { ...existing }, 1), true);
});

Deno.test('castle day and morning wording identify the same event', () => {
  assertEquals(isSameCapturedEvent(
    { title: 'Year 3 Castle DT Day', event_date: '2026-12-16', start_at: '2026-12-16T09:00:00' },
    { title: 'Year 3 Castle DT Morning', event_date: '2026-12-16' },
  ), true);
});

Deno.test('movie picnic wording, order and the move typo identify the same event', () => {
  assertEquals(isSameCapturedEvent(
    { title: 'Year 3 Movie Afternoon and Christmas Picnic', event_date: '2026-12-17' },
    { title: 'Year 3 Picnic and Move Afternoon', event_date: '2026-12-17' },
  ), true);
});

Deno.test('different events on the same date stay separate', () => {
  assertEquals(isSameCapturedEvent(
    { title: 'Year 3 Christmas Lunch', event_date: '2026-12-17' },
    { title: 'Year 3 Christmas Party', event_date: '2026-12-17' },
  ), false);
});

Deno.test('matching titles on different dates or at different explicit times stay separate', () => {
  assertEquals(isSameCapturedEvent(
    { title: 'Year 3 Castle DT Day', event_date: '2026-12-16' },
    { title: 'Year 3 Castle DT Morning', event_date: '2026-12-17' },
  ), false);
  assertEquals(isSameCapturedEvent(
    { title: 'Year 3 Castle DT Morning', event_date: '2026-12-16', start_at: '2026-12-16T09:00:00Z' },
    { title: 'Year 3 Castle DT Morning', event_date: '2026-12-16', start_at: '2026-12-16T13:00:00Z' },
  ), false);
});

Deno.test('an explicit correction matches the original event across a date change', () => {
  assertEquals(isUpdatedCapturedEvent(
    { title: 'Year 3 Castle DT Day', event_date: '2026-12-16', start_at: '2026-12-16T09:00:00' },
    { title: 'Castle Design and Technology Morning', event_date: '2026-12-18', start_at: '2026-12-18T10:00:00' },
    '2026-12-16',
  ), true);
});

Deno.test('a correction cannot move an event from a different previous date', () => {
  assertEquals(isUpdatedCapturedEvent(
    { title: 'Year 3 Castle DT Day', event_date: '2026-12-17' },
    { title: 'Castle DT Day', event_date: '2026-12-18' },
    '2026-12-16',
  ), false);
});

Deno.test('an explicit correction matches a same-day time change despite title variation', () => {
  assertEquals(isUpdatedCapturedEvent(
    { title: 'Year 3 Movie Afternoon and Christmas Picnic', event_date: '2026-12-17', start_at: '2026-12-17T13:00:00' },
    { title: 'Year 3 Picnic and Move Afternoon', event_date: '2026-12-17', start_at: '2026-12-17T14:30:00' },
    null,
  ), true);
});

Deno.test('moving a date preserves its known local time', () => {
  assertEquals(moveEventDateTime('2026-12-16T09:00:00', '2026-12-16', '2026-12-18'), '2026-12-18T09:00:00');
  assertEquals(moveEventDateTime(null, '2026-12-16', '2026-12-18'), null);
});

Deno.test('a shorter duplicate reminder cannot replace the richer event description', () => {
  const detailed = 'Year 3 children will be making castles in groups of 3 using recycled materials. Parents and carers are invited to assist during the morning from 9am until 12pm.';
  assertEquals(moreInformativeDescription(detailed, 'Year 3 Castle Design & Technology morning.'), detailed);
});

Deno.test('a later description with more detail replaces a shorter original', () => {
  assertEquals(moreInformativeDescription(
    'Bring a packed lunch.',
    'Bring a packed lunch and a water bottle.',
  ), 'Bring a packed lunch and a water bottle.');
});

Deno.test('daily digest boundaries honour London winter and summer time', () => {
  assertEquals(londonBoundary('2026-12-13'), '2026-12-13T00:00:00.000Z');
  assertEquals(londonBoundary('2026-07-01'), '2026-06-30T23:00:00.000Z');
  assertEquals(londonBoundary('2026-07-01', true), '2026-07-01T23:00:00.000Z');
  assertEquals(londonDate(new Date('2026-07-01T23:30:00Z')), '2026-07-02');
});

Deno.test('email event times are stored as UK time in summer and winter', async () => {
  const { londonLocalToUtc, moveEventDateTime } = await import('../_shared/schoolEventRules.ts');
  if (londonLocalToUtc('2027-06-10', '09:00') !== '2027-06-10T08:00:00.000Z') throw new Error('BST wrong');
  if (londonLocalToUtc('2026-12-16', '09:00') !== '2026-12-16T09:00:00.000Z') throw new Error('GMT wrong');
  if (moveEventDateTime('2027-03-26T09:00:00+00:00', '2027-03-26', '2027-04-02') !== '2027-04-02T08:00:00.000Z') throw new Error('move across BST wrong');
});
