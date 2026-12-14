export function londonDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function londonBoundary(date: string, next = false): string {
  const base = new Date(`${date}T00:00:00Z`);
  if (next) base.setUTCDate(base.getUTCDate() + 1);
  let guess = base;
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(guess);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const represented = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    guess = new Date(base.getTime() - (represented - guess.getTime()));
  }
  return guess.toISOString();
}

export function validSenderFilters(filters: string[]): string[] {
  return filters.map((filter) => filter.trim().toLowerCase()).filter((filter) =>
    /^@[a-z0-9.-]+\.[a-z]{2,}$/.test(filter) || /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(filter)
  ).slice(0, 20);
}

export function matchesSender(address: string, filters: string[]): boolean {
  const email = address.trim().toLowerCase();
  return validSenderFilters(filters).some((filter) => filter.startsWith('@') ? email.endsWith(filter) : email === filter);
}

export type EventIdentityFields = {
  title: string;
  event_date: string;
  start_at?: string | null;
};

const TITLE_FILLER_WORDS = new Set(['a', 'an', 'and', 'at', 'day', 'for', 'in', 'morning', 'of', 'on', 'the', 'to', 'with']);

function eventTitleTokens(title: string): Set<string> {
  const normalised = title.toLowerCase()
    .replace(/\b(?:year|yr)\s*\d+\b/g, ' ')
    .replace(/\bdesign\s*(?:and|&)\s*technology\b/g, ' dt ')
    .replace(/\bmove\b/g, 'movie')
    .replace(/[^a-z0-9]+/g, ' ');
  return new Set(normalised.split(/\s+/).filter((word) => word && !TITLE_FILLER_WORDS.has(word)));
}

/** Compare only the meaningful title tokens, allowing AI wording variations. */
export function isSameCapturedEventTitle(first: Pick<EventIdentityFields, 'title'>, second: Pick<EventIdentityFields, 'title'>): boolean {
  const firstTokens = eventTitleTokens(first.title);
  const secondTokens = eventTitleTokens(second.title);
  if (!firstTokens.size || !secondTokens.size) return false;
  const shared = [...firstTokens].filter((word) => secondTokens.has(word));
  const all = new Set([...firstTokens, ...secondTokens]);
  return shared.length === all.size || shared.length / all.size >= 0.7;
}

/** Match ordinary repeats without merging separate sessions or events on other dates. */
export function isSameCapturedEvent(first: EventIdentityFields, second: EventIdentityFields): boolean {
  if (first.event_date !== second.event_date) return false;
  if (first.start_at && second.start_at) {
    const firstTime = Date.parse(first.start_at);
    const secondTime = Date.parse(second.start_at);
    if (Number.isFinite(firstTime) && Number.isFinite(secondTime) && firstTime !== secondTime) return false;
  }
  return isSameCapturedEventTitle(first, second);
}

/** Explicit corrections may change date/time, but an announced previous date must still agree. */
export function isUpdatedCapturedEvent(
  candidate: EventIdentityFields,
  incoming: EventIdentityFields,
  previousEventDate: string | null,
): boolean {
  if (previousEventDate && candidate.event_date !== previousEventDate) return false;
  return isSameCapturedEventTitle(candidate, incoming);
}

/** Preserve a known time when an event moves to another date. */
export function moveEventDateTime(value: string | null, fromDate: string, toDate: string): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return value;
  if (/(?:Z|[+-]\d{2}:?\d{2})$/.test(value) && Number.isFinite(Date.parse(value))) {
    const hhmm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
    const londonDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(value));
    const shift = Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`);
    if (!Number.isFinite(shift)) return value;
    const target = new Date(Date.parse(`${londonDate}T00:00:00Z`) + shift).toISOString().slice(0, 10);
    return londonLocalToUtc(target, hhmm) ?? value;
  }
  const from = Date.parse(`${fromDate}T00:00:00Z`);
  const to = Date.parse(`${toDate}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return value;
  const moved = new Date(Date.parse(`${value.slice(0, 10)}T00:00:00Z`) + (to - from));
  return `${moved.toISOString().slice(0, 10)}${value.slice(10)}`;
}

/** Do not replace a useful description with a shorter reminder's paraphrase. */
export function moreInformativeDescription(existing: string | null, incoming: string | null): string | null {
  const current = existing?.trim() ?? '';
  const next = incoming?.trim() ?? '';
  if (!current) return next || null;
  if (!next) return current;
  const currentNormal = current.toLowerCase().replace(/\s+/g, ' ');
  const nextNormal = next.toLowerCase().replace(/\s+/g, ' ');
  if (currentNormal.includes(nextNormal)) return current;
  if (nextNormal.includes(currentNormal)) return next;
  return next.length > current.length ? next : current;
}

export type EventChangeFields = {
  description: string | null;
  start_at: string | null;
  end_at: string | null;
  end_date: string | null;
};

/** Repeats are ignored unless a later message adds core details or a new action. */
export function hasNewCoreEventDetails(existing: EventChangeFields, incoming: EventChangeFields, newActionCount: number): boolean {
  return newActionCount > 0 || Boolean(
    (incoming.description && incoming.description !== existing.description) ||
    (incoming.start_at && incoming.start_at !== existing.start_at) ||
    (incoming.end_at && incoming.end_at !== existing.end_at) ||
    (incoming.end_date && incoming.end_date !== existing.end_date)
  );
}

/** Convert a UK wall-clock date and HH:mm time to a UTC ISO timestamp (handles GMT/BST). */
export function londonLocalToUtc(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const naive = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(naive)) return null;
  const offsetAt = (ms: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - ms;
  };
  let utc = naive - offsetAt(naive);
  utc = naive - offsetAt(utc);
  return new Date(utc).toISOString();
}
