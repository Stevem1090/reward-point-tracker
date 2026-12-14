import { describe, expect, it } from 'bun:test';
import { accountConnectionUpdate, parseSenderFilters } from '../src/utils/schoolAccountSettings';

describe('school account settings', () => {
  it('disconnecting stops email and calendar scans and clears a scan lease', () => {
    expect(accountConnectionUpdate(false)).toEqual({
      enabled: false,
      scan_emails: false,
      scan_calendar: false,
      paused_reason: null,
      last_error: null,
      lease_expires_at: null,
      rate_limit_count: 0,
    });
  });

  it('reconnecting leaves scanning off until the family master enables it', () => {
    expect(accountConnectionUpdate(true).enabled).toBe(true);
    expect(accountConnectionUpdate(true).scan_emails).toBe(false);
  });

  it('normalises and deduplicates email sender filters', () => {
    expect(parseSenderFilters('@SchoolComms.com\noffice@school.com, @schoolcomms.com')).toEqual([
      '@schoolcomms.com',
      'office@school.com',
    ]);
  });

  it('rejects incomplete sender filters', () => {
    expect(() => parseSenderFilters('schoolcomms')).toThrow('complete email addresses or @domain filters');
  });
});
