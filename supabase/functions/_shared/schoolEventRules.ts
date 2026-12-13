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

export type EventChangeFields = {
  description: string | null;
  category: string | null;
  start_at: string | null;
  end_at: string | null;
  end_date: string | null;
};

/** Repeats are ignored unless a later message adds core details or a new action. */
export function hasNewCoreEventDetails(existing: EventChangeFields, incoming: EventChangeFields, newActionCount: number): boolean {
  return newActionCount > 0 || Boolean(
    (incoming.description && incoming.description !== existing.description) ||
    (incoming.category && incoming.category !== existing.category) ||
    (incoming.start_at && incoming.start_at !== existing.start_at) ||
    (incoming.end_at && incoming.end_at !== existing.end_at) ||
    (incoming.end_date && incoming.end_date !== existing.end_date)
  );
}
