import { describe, expect, test } from 'bun:test';
import { androidChannelFor, digestHeadline, digestPushBody, normaliseDigestSections, DIGEST_HEADLINE_MAX } from '../supabase/functions/_shared/schoolDigest';
import { parseDigestSections } from '../src/utils/schoolEvents';

describe('school digest sections', () => {
  test('keeps one heading per topic and strips bullet and bold marks', () => {
    expect(normaliseDigestSections([
      { heading: '**Lost property:**', points: ['- Check before Friday', '  '] },
      { heading: 'Clubs', points: [] },
      { heading: '', points: ['orphan'] },
      'nonsense',
    ])).toEqual([{ heading: 'Lost property', points: ['Check before Friday'] }]);
  });
  test('non-list input gives no sections', () => {
    expect(normaliseDigestSections('a paragraph')).toEqual([]);
    expect(parseDigestSections(null)).toEqual([]);
  });
  test('the app reads saved sections', () => {
    expect(parseDigestSections([{ heading: 'Year 3', points: ['Thank you from Mrs Jones'] }]))
      .toEqual([{ heading: 'Year 3', points: ['Thank you from Mrs Jones'] }]);
  });
});

describe('school digest notification text', () => {
  test('long headlines are cut at a word within the limit', () => {
    const long = 'Please check the school lost property before unclaimed items are donated or recycled this Friday, and note that the club booking system is currently down due to a system-wide issue affecting all families.';
    const headline = digestHeadline(long);
    expect(headline.length).toBeLessThanOrEqual(DIGEST_HEADLINE_MAX);
    expect(headline.endsWith('…')).toBe(true);
    expect(long.startsWith(headline.slice(0, -1))).toBe(true);
  });
  test('falls back to topic names when no headline is given', () => {
    expect(digestHeadline('', [{ heading: 'Lost property', points: ['x'] }, { heading: 'Clubs', points: ['y'] }])).toBe('Lost property, Clubs.');
  });
  test('adds the action count', () => {
    expect(digestPushBody('Clubs reopen tomorrow.', 0)).toBe('Clubs reopen tomorrow.');
    expect(digestPushBody('Clubs reopen tomorrow.', 1)).toBe('Clubs reopen tomorrow. 1 action needs attention.');
    expect(digestPushBody('Clubs reopen tomorrow.', 2)).toBe('Clubs reopen tomorrow. 2 actions need attention.');
  });
});

describe('android notification category', () => {
  test('school summaries use task reminders until the phone reports the school category', () => {
    expect(androidChannelFor('school_digest', null)).toBe('task_reminders');
    expect(androidChannelFor('school_digest', ['task_reminders'])).toBe('task_reminders');
    expect(androidChannelFor('school_digest', ['task_reminders', 'school_digest'])).toBe('school_digest');
  });
  test('other categories are unchanged', () => {
    expect(androidChannelFor('freezer_alerts', null)).toBe('freezer_alerts');
  });
});
