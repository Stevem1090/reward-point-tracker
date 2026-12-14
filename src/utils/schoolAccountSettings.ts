export const DEFAULT_SCHOOL_AI_CONTEXT = 'Capture only clear, relevant school events and required actions for our child in Year 3. Ignore other year groups and general school noise.';

export const validSenderFilter = (value: string) =>
  /^@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function parseSenderFilters(value: string): string[] {
  const filters = [...new Set(value.split(/[\n,]+/).map((item) => item.trim().toLowerCase()).filter(Boolean))];
  if (filters.some((filter) => !validSenderFilter(filter))) {
    throw new Error('Use complete email addresses or @domain filters, one per line.');
  }
  return filters;
}

export function accountConnectionUpdate(connected: boolean) {
  return {
    enabled: connected,
    scan_emails: false,
    scan_calendar: false,
    paused_reason: null,
    last_error: null,
    lease_expires_at: null,
    rate_limit_count: 0,
  };
}
