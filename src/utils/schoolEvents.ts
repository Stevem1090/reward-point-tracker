export function localDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function schoolEventWindow(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(today);
  end.setDate(end.getDate() + ((7 - end.getDay()) % 7) + 7);
  end.setHours(23, 59, 59, 999);
  return { today, end, startDate: localDateKey(today), endDate: localDateKey(end) };
}

export function validSchoolDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00`);
  return !Number.isNaN(parsed.getTime()) && localDateKey(parsed) === value;
}

export function formatSchoolDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function groupSchoolEvents<T extends { event_date: string }>(events: T[]) {
  const groups = new Map<string, T[]>();
  for (const event of events) groups.set(event.event_date, [...(groups.get(event.event_date) ?? []), event]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function safeSchoolLink(value: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function outlookAppLink(source: string, externalId: string | null) {
  if (source !== 'outlook_email' || !externalId?.trim()) return undefined;
  return `ms-outlook://emails/message/open?restID=${encodeURIComponent(externalId.trim())}`;
}

export function formatSchoolTime(value: string) {
  const localTime = value.match(/^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})(?!.*(?:Z|[+-]\d{2}:\d{2})$)/);
  if (localTime) return localTime[1];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London',
  }).format(parsed);
}

export type DigestAction = {
  action_id: string;
  description: string;
  due_date: string | null;
  event_title: string;
};

export function parseDigestActions(value: unknown): DigestAction[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || typeof item.action_id !== 'string' || typeof item.description !== 'string') return [];
    return [{
      action_id: item.action_id,
      description: item.description,
      due_date: typeof item.due_date === 'string' && validSchoolDate(item.due_date) ? item.due_date : null,
      event_title: typeof item.event_title === 'string' ? item.event_title : '',
    }];
  });
}

export type DigestSection = { heading: string; points: string[] };

/** Topic sections saved with a digest; older digests have none and show their paragraph instead. */
export function parseDigestSections(value: unknown): DigestSection[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || typeof item.heading !== 'string' || !Array.isArray(item.points)) return [];
    const points = item.points.filter((point: unknown): point is string => typeof point === 'string' && point.trim().length > 0);
    return item.heading.trim() && points.length ? [{ heading: item.heading.trim(), points }] : [];
  });
}
