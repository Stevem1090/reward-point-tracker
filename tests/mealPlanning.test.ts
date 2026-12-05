import { describe, it, expect } from "vitest";
import { bucketRecentMeals, servingsFor, isHardBlocked, buildHouseholdContext } from "../supabase/functions/generate-meal-plan/planning";

describe("meal plan recency decay", () => {
  const target = "2026-11-30";
  const history = [
    { meal_name: "Cheesy Fajita Orzotto", week_start_date: "2026-11-23" },
    { meal_name: "Crying Tiger Beef", week_start_date: "2026-11-09" },
    { meal_name: "Naked Beef Burrito", week_start_date: "2026-11-16" },
    { meal_name: "Beef Ragu", week_start_date: "2026-11-02" },
  ];
  it("hard-blocks only last week's meals", () => {
    expect(bucketRecentMeals(history, target).hardBlock).toEqual(["Cheesy Fajita Orzotto"]);
  });
  it("treats 2–3 weeks ago as soft and ignores older", () => {
    const soft = bucketRecentMeals(history, target).softAvoid.map((s) => s.name).sort();
    expect(soft).toEqual(["Crying Tiger Beef", "Naked Beef Burrito"]);
  });
  it("a meal eaten last week is not also listed as soft", () => {
    const r = bucketRecentMeals([...history, { meal_name: "Cheesy Fajita Orzotto", week_start_date: "2026-11-16" }], target);
    expect(r.softAvoid.map((s) => s.name)).not.toContain("Cheesy Fajita Orzotto");
  });
  it("matches blocked names loosely", () => {
    expect(isHardBlocked("cheesy fajita orzotto!", ["Cheesy Fajita Orzotto"])).toBe(true);
  });
});

describe("servings", () => {
  it("equals the number of people eating", () => {
    expect(servingsFor({ day: "Tuesday", diners: [{ name: "Dad" }, { name: "Mum" }] })).toBe(2);
  });
  it("falls back to 4 when nobody is set", () => {
    expect(servingsFor(undefined)).toBe(4);
  });
});

describe('explicit household preferences', () => {
  it('passes editable family habits and the day guideline without fixed weekday timing', () => {
    const context = buildHouseholdContext('Quick meals or slow cooker when Tash and Steve work', [
      { day: 'Monday', guideline: 'We have time for a long dinner tonight', diners: [{ name: 'Steve' }] },
    ]);
    expect(context.family_summary).toBe('Quick meals or slow cooker when Tash and Steve work');
    expect(context.days[0].guideline).toBe('We have time for a long dinner tonight');
  });
  it('does not infer a child spice preference when none was supplied', () => {
    const context = buildHouseholdContext('', [{ day: 'Monday', diners: [{ name: 'Child', age: 7 }] }]);
    expect(context.days[0].diners[0].spice_preference).toBeNull();
  });
  it('preserves a child liking hot food and an adult avoiding spice', () => {
    const context = buildHouseholdContext('', [{ day: 'Tuesday', diners: [
      { name: 'Child', age: 7, spice_preference: 'hot', loves: 'Curry' },
      { name: 'Steve', age: 35, spice_preference: 'none', dislikes: 'Chilli', allergies: 'Peanuts' },
    ] }]);
    expect(context.days[0].diners.map((d) => d.spice_preference)).toEqual(['hot', 'none']);
    expect(context.days[0].diners[1].allergies).toBe('Peanuts');
    expect(context.days[0].diners[1].dislikes).toBe('Chilli');
  });
});
