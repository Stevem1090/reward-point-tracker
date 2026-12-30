// Pure rules for the daily school digest: the scannable sections shown in the app,
// the short headline used for the phone notification, and the Android channel choice.

export type DigestSection = { heading: string; points: string[] };

export const DIGEST_HEADLINE_MAX = 160;
export const DIGEST_PUSH_MAX = 220;

const clean = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** Keeps only well-formed topics: a short heading with at least one bullet point. */
export function normaliseDigestSections(value: unknown): DigestSection[] {
  if (!Array.isArray(value)) return [];
  const sections: DigestSection[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as { heading?: unknown; points?: unknown };
    const heading = clean(raw.heading, 60).replace(/[:.]+$/, '');
    const points = (Array.isArray(raw.points) ? raw.points : [])
      .map((point) => clean(point, 300)).filter(Boolean).slice(0, 6);
    if (heading && points.length) sections.push({ heading, points });
    if (sections.length === 8) break;
  }
  return sections;
}

/** One short line for the notification; cut at a word so it never ends mid-word. */
export function digestHeadline(value: unknown, sections: DigestSection[] = []): string {
  let text = clean(value, 2000);
  if (!text && sections.length) text = `${sections.map((s) => s.heading).join(', ')}.`;
  if (text.length <= DIGEST_HEADLINE_MAX) return text;
  const cut = text.slice(0, DIGEST_HEADLINE_MAX - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > 80 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, '')}…`;
}

export function digestPushBody(headline: string, actionCount: number): string {
  const actions = actionCount > 0
    ? ` ${actionCount} action${actionCount === 1 ? '' : 's'} need${actionCount === 1 ? 's' : ''} attention.`
    : '';
  return `${headline}${actions}`.trim().slice(0, DIGEST_PUSH_MAX);
}

/**
 * Android drops a notification aimed at a category the installed app does not have.
 * The school summary category arrived after the first app builds, so it is used only
 * when the phone has reported it; otherwise the summary goes out as a task reminder.
 */
export function androidChannelFor(wanted: string, reported: unknown): string {
  if (wanted !== 'school_digest' && wanted !== 'annual_dates') return wanted;
  return Array.isArray(reported) && reported.includes(wanted) ? wanted : 'task_reminders';
}
