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
