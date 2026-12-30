export type AnnualDate = {
  id: string;
  family_id: string;
  kind: "birthday" | "anniversary" | "other";
  name: string;
  month: number;
  day: number;
  year: number | null;
  details: string;
  send_card: boolean;
};
export function londonDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function occurrence(
  event: Pick<AnnualDate, "month" | "day">,
  year: number,
) {
  // Observe leap-day dates on 28 February in non-leap years.
  const max = new Date(Date.UTC(year, event.month, 0)).getUTCDate();
  return `${year}-${String(event.month).padStart(2, "0")}-${String(Math.min(event.day, max)).padStart(2, "0")}`;
}
export function nextOccurrence(
  event: Pick<AnnualDate, "month" | "day" | "year">,
  today = londonDate(),
) {
  const year = Math.max(Number(today.slice(0, 4)), event.year ?? 0);
  const date = occurrence(event, year);
  return date < today ? occurrence(event, year + 1) : date;
}
export function upcoming(
  events: AnnualDate[],
  today = londonDate(),
  days?: number,
) {
  return events
    .map((event) => ({
      ...event,
      nextDate: nextOccurrence(event, today),
      age:
        event.kind === "birthday" && event.year
          ? Number(nextOccurrence(event, today).slice(0, 4)) - event.year
          : null,
    }))
    .filter((e) => days === undefined || e.nextDate <= shiftDate(today, days))
    .sort(
      (a, b) =>
        a.nextDate.localeCompare(b.nextDate) || a.name.localeCompare(b.name),
    );
}
export function annualLabel(event: AnnualDate) {
  return event.kind === "birthday"
    ? `${event.name}'s birthday`
    : event.kind === "anniversary"
      ? `${event.name}'s anniversary`
      : event.name;
}
export function reminderGroups(events: AnnualDate[], today: string) {
  const groups = new Map<
    string,
    { family: string; date: string; early: boolean; events: AnnualDate[] }
  >();
  for (const early of [true, false]) {
    const date = early ? shiftDate(today, 14) : today;
    for (const event of events) {
      if (early && !event.send_card) continue;
      if (event.year && event.year > Number(date.slice(0, 4))) continue;
      if (occurrence(event, Number(date.slice(0, 4))) !== date) continue;
      const key = `${event.family_id}:${date}:${early}`;
      if (!groups.has(key))
        groups.set(key, { family: event.family_id, date, early, events: [] });
      groups.get(key)!.events.push(event);
    }
  }
  return [...groups.values()];
}
export function reminderCopy(events: AnnualDate[], early: boolean) {
  if (early) {
    const cards = events.filter((e) => e.send_card).length;
    return {
      title: `${cards} card${cards === 1 ? "" : "s"} needed`,
      body: `Buy or make ${cards === 1 ? "a card" : `${cards} cards`} for: ${events.map(annualLabel).join("; ")}. In two weeks.`,
    };
  }
  return {
    title: "Today’s annual reminders",
    body: events
      .map((e) =>
        e.kind === "other"
          ? `Today: ${e.name}${e.details ? ` — ${e.details}` : ""}.`
          : `Wish ${e.name} a happy ${e.kind}.`,
      )
      .join("\n"),
  };
}
export function normaliseLayout(
  order: unknown,
  hidden: unknown,
  ids: string[],
) {
  const valid = (x: unknown): string[] =>
    Array.isArray(x)
      ? [
          ...new Set(
            x.filter(
              (id): id is string => typeof id === "string" && ids.includes(id),
            ),
          ),
        ]
      : [];
  const saved = valid(order);
  return {
    order: [...saved, ...ids.filter((id) => !saved.includes(id))],
    hidden: valid(hidden),
  };
}
