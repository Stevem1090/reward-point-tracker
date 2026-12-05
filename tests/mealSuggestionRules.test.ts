import { describe, it, expect } from 'vitest';
import { retainedDinnerNames } from '../src/utils/mealRegeneration';
import { eligibleLibraryRating, suggestionProblems } from '../supabase/functions/generate-meal-plan/planning';
import { isValidMealRating, scrubMealRating, stepMealRating, tapStarRating } from '../src/utils/mealRating';

describe('partial dinner generation', () => {
  it('keeps pending and approved dinners except the days being replaced', () => {
    expect(retainedDinnerNames([
      { day_of_week: 'Saturday', meal_name: 'Old dinner', status: 'rejected' },
      { day_of_week: 'Sunday', meal_name: 'Garlic Butter Chicken', status: 'pending' },
      { day_of_week: 'Monday', meal_name: 'Paneer curry', status: 'approved' },
      { day_of_week: 'Tuesday', meal_name: 'Lunch', meal_type: 'lunch' },
    ], ['Saturday'])).toEqual(['Garlic Butter Chicken', 'Paneer curry']);
  });
  it('rejects a regenerated dinner already pending elsewhere', () => {
    expect(suggestionProblems([{ day_of_week: 'Saturday', meal_name: 'garlic butter chicken!' }], ['Saturday'], ['Garlic Butter Chicken'])).toHaveLength(1);
  });
  it('rejects duplicate dinners within a newly generated set', () => {
    expect(suggestionProblems([{ day_of_week: 'Monday', meal_name: 'Curry' }, { day_of_week: 'Tuesday', meal_name: 'Curry!' }], ['Monday', 'Tuesday'], [])).toHaveLength(1);
  });
  it('rejects a missing requested day', () => {
    expect(suggestionProblems([], ['Monday'], [])).toHaveLength(1);
  });
  it('accepts a new idea alongside a distinct library dinner', () => {
    expect(suggestionProblems([{ day_of_week: 'Monday', meal_name: 'New lentil bake' }], ['Monday'], ['Paneer curry'])).toEqual([]);
  });
});

describe('library rotation', () => {
  it('allows unrated recipes', () => expect(eligibleLibraryRating(null)).toBe(true));
  it('allows recipes below 4 stars, including half stars', () => {
    expect(eligibleLibraryRating(3)).toBe(true);
    expect(eligibleLibraryRating(3.5)).toBe(true);
  });
  it('retains the existing exclusion below 3 stars', () => expect(eligibleLibraryRating(2.5)).toBe(false));
});

describe('half-star reviews', () => {
  it('accepts every half-star value from 1 to 5', () => {
    for (const value of [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]) expect(isValidMealRating(value)).toBe(true);
  });
  it('rejects out-of-range and non-half-star values', () => {
    for (const value of [0, 0.5, 3.25, 5.5, NaN]) expect(isValidMealRating(value)).toBe(false);
  });
  it('taps once for full star, again for half star, and a third time to clear', () => {
    expect(tapStarRating(null, 4)).toBe(4);
    expect(tapStarRating(4, 4)).toBe(3.5);
    expect(tapStarRating(3.5, 4)).toBe(0);
    expect(tapStarRating(4, 3)).toBe(3);
    expect(tapStarRating(1, 1)).toBe(0);
  });
  it('scrubs across the star track in half-star steps within 1–5', () => {
    expect(scrubMealRating(0)).toBe(1);
    expect(scrubMealRating(0.15)).toBe(1);
    expect(scrubMealRating(0.65)).toBe(3.5);
    expect(scrubMealRating(0.75)).toBe(4);
    expect(scrubMealRating(1)).toBe(5);
  });
  it('adjusts keyboard ratings in half steps within 1–5', () => {
    expect(stepMealRating(4, -1)).toBe(3.5);
    expect(stepMealRating(4, 1)).toBe(4.5);
    expect(stepMealRating(1, -1)).toBe(1);
    expect(stepMealRating(5, 1)).toBe(5);
  });
});
