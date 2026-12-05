// Pure helpers for the meal plan generator (no Deno/npm imports so Vitest can test them).

export const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export interface Diner {
  name: string;
  age?: number | null;
  relationship?: string | null;
  loves?: string | null;
  dislikes?: string | null;
  allergies?: string | null;
  cooking_notes?: string | null;
  spice_preference?: 'none' | 'mild' | 'medium' | 'hot' | null;
}

export interface DayPlan {
  day: string;
  diners: Diner[];
  guideline?: string | null;
}

export interface HistoryMeal {
  meal_name: string;
  week_start_date: string; // YYYY-MM-DD (Monday)
}

export const DEFAULT_SERVINGS = 4;

/** Only explicit household preferences: no spice/time defaults inferred from ages or weekdays. */
export function buildHouseholdContext(summary: string, plans: DayPlan[]) {
  return {
    family_summary: summary,
    days: plans.map((p) => ({
      day: p.day,
      guideline: p.guideline ?? '',
      servings: servingsFor(p),
      diners: p.diners.map((d) => ({
        name: d.name,
        age: d.age ?? null,
        relationship: d.relationship ?? null,
        loves: d.loves ?? null,
        dislikes: d.dislikes ?? null,
        allergies: d.allergies ?? null,
        cooking_notes: d.cooking_notes ?? null,
        spice_preference: d.spice_preference ?? null,
      })),
    })),
  };
}

/** Whole weeks between a past plan's Monday and the target Monday (1 = last week). */
export function weeksBefore(pastWeekStart: string, targetWeekStart: string): number {
  const ms = Date.parse(targetWeekStart + "T00:00:00Z") - Date.parse(pastWeekStart + "T00:00:00Z");
  return Math.round(ms / (7 * 24 * 3600 * 1000));
}

/**
 * Recency decay: meals from last week are hard-blocked; meals from 2–3 weeks ago are a soft
 * "prefer something fresher" signal; anything older is free to use.
 */
export function bucketRecentMeals(history: HistoryMeal[], targetWeekStart: string) {
  const hard = new Set<string>();
  const soft = new Map<string, number>();
  for (const m of history) {
    const name = m.meal_name?.trim();
    if (!name) continue;
    const w = weeksBefore(m.week_start_date, targetWeekStart);
    if (w === 1) hard.add(name);
    else if (w === 2 || w === 3) {
      const prev = soft.get(name);
      if (prev === undefined || w < prev) soft.set(name, w);
    }
  }
  for (const name of hard) soft.delete(name);
  return {
    hardBlock: [...hard],
    softAvoid: [...soft.entries()].map(([name, weeksAgo]) => ({ name, weeksAgo })),
  };
}

/** Portions follow the number of people eating that day. */
export function servingsFor(plan: DayPlan | undefined): number {
  const n = plan?.diners?.length ?? 0;
  return n > 0 ? n : DEFAULT_SERVINGS;
}

export const normaliseMealName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function isHardBlocked(mealName: string, hardBlock: string[]): boolean {
  const n = normaliseMealName(mealName);
  return hardBlock.some((h) => normaliseMealName(h) === n);
}

export function describeDiner(d: Diner): string {
  const bits = [d.name];
  const who = [d.relationship, d.age != null ? `age ${d.age}` : null].filter(Boolean).join(", ");
  if (who) bits.push(`(${who})`);
  const prefs = [
    d.loves ? `loves: ${d.loves}` : null,
    d.dislikes ? `dislikes: ${d.dislikes}` : null,
    d.allergies ? `ALLERGIES: ${d.allergies}` : null,
    d.cooking_notes ? `notes: ${d.cooking_notes}` : null,
    d.spice_preference ? `spice preference: ${d.spice_preference}` : null,
  ].filter(Boolean);
  if (prefs.length) bits.push("— " + prefs.join("; "));
  return bits.join(" ");
}

/** Unrated and 3–3.9-star recipes remain eligible; avoid only averages below 3. */
export function eligibleLibraryRating(avg: number | null): boolean {
  return avg === null || avg >= 3;
}

/** Reject exact/normalised duplicates before replacing any stored meals. */
export function suggestionProblems(
  meals: { day_of_week: string; meal_name: string }[],
  days: string[], blockedNames: string[],
): string[] {
  const seen = new Set(blockedNames.map(normaliseMealName));
  const problems: string[] = [];
  for (const day of days) {
    const matches = meals.filter(m => m.day_of_week === day);
    const meal = matches[0];
    if (matches.length !== 1 || !meal?.meal_name?.trim()) {
      problems.push(`${day}: missing or multiple suggestions`);
      continue;
    }
    const name = normaliseMealName(meal.meal_name);
    if (seen.has(name)) problems.push(`${day}: duplicate or blocked meal "${meal.meal_name}"`);
    seen.add(name);
  }
  return problems;
}
