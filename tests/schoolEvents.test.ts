import { describe, expect, test } from 'bun:test';
import { formatSchoolTime, groupSchoolEvents, localDateKey, outlookAppLink, parseDigestActions, safeSchoolLink, schoolEventWindow, validSchoolDate } from '../src/utils/schoolEvents';

describe('school event window', () => {
  test('Monday includes the following Sunday, not this Sunday', () => {
    const result = schoolEventWindow(new Date(2026, 6, 6, 18, 30));
    expect(result.startDate).toBe('2026-07-06');
    expect(result.endDate).toBe('2026-07-19');
    expect(result.today.getHours()).toBe(0);
    expect(result.end.getHours()).toBe(23);
  });
  test('Sunday includes the next Sunday', () => {
    const result = schoolEventWindow(new Date(2026, 6, 12, 23, 59));
    expect(result.startDate).toBe('2026-07-12');
    expect(result.endDate).toBe('2026-07-19');
  });
  test('crosses year boundaries and does not mutate the input', () => {
    const now = new Date(2026, 11, 31, 8, 15);
    const original = now.getTime();
    const result = schoolEventWindow(now);
    expect(result.startDate).toBe('2026-12-31');
    expect(result.endDate).toBe('2027-01-10');
    expect(now.getTime()).toBe(original);
  });
  test('uses local calendar dates across DST periods', () => {
    expect(schoolEventWindow(new Date(2026, 2, 28, 23, 30)).endDate).toBe('2026-04-05');
    expect(schoolEventWindow(new Date(2026, 9, 24, 23, 30)).endDate).toBe('2026-11-01');
    expect(localDateKey(new Date(2026, 2, 28))).toBe('2026-03-28');
  });
});

test('groups chronologically without changing event order within a day', () => {
  const events = [{ id: 'a', event_date: '2026-07-08' }, { id: 'b', event_date: '2026-07-06' }, { id: 'c', event_date: '2026-07-08' }];
  expect(groupSchoolEvents(events)).toEqual([['2026-07-06', [events[1]]], ['2026-07-08', [events[0], events[2]]]]);
});

test('validates actual dates, including leap years', () => {
  expect(validSchoolDate('2028-02-29')).toBe(true);
  expect(validSchoolDate('2026-02-29')).toBe(false);
  expect(validSchoolDate('2026-13-01')).toBe(false);
  expect(validSchoolDate('2026-7-01')).toBe(false);
  expect(validSchoolDate(null)).toBe(false);
});

test('allows only HTTP and HTTPS source links', () => {
  expect(safeSchoolLink('https://school.example/event')).toBe('https://school.example/event');
  expect(safeSchoolLink('javascript:alert(1)')).toBeUndefined();
  expect(safeSchoolLink('/relative')).toBeUndefined();
});

test('builds Outlook app links only for captured Outlook emails', () => {
  expect(outlookAppLink('outlook_email', 'message/id+1')).toBe('ms-outlook://emails/message/open?restID=message%2Fid%2B1');
  expect(outlookAppLink('gmail_email', 'message-1')).toBeUndefined();
  expect(outlookAppLink('outlook_calendar', 'event-1')).toBeUndefined();
  expect(outlookAppLink('outlook_email', null)).toBeUndefined();
});

test('formats captured school times without shifting local or London times', () => {
  expect(formatSchoolTime('2026-12-17T09:15:00')).toBe('09:15');
  expect(formatSchoolTime('2026-07-01T09:15:00+01:00')).toBe('09:15');
  expect(formatSchoolTime('not-a-date')).toBe('');
});

test('parses digest snapshots defensively', () => {
  expect(parseDigestActions([{ action_id: 'a', description: 'Bring PE kit', due_date: '2026-07-08', event_title: 'Sports day' }, null, { description: 'Missing action ID' }])).toEqual([{ action_id: 'a', description: 'Bring PE kit', due_date: '2026-07-08', event_title: 'Sports day' }]);
});
