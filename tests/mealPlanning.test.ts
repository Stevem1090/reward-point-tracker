import { describe, it, expect } from "vitest";
import { bucketRecentMeals, servingsFor, isHardBlocked } from "../supabase/functions/generate-meal-plan/planning";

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
