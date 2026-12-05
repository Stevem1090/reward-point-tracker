interface PlannedMeal {
  day_of_week: string;
  meal_name: string;
  status?: string;
  meal_type?: string | null;
}

/** Every retained dinner, including pending meals, informs partial generation. */
export function retainedDinnerNames(meals: PlannedMeal[], replacingDays: string[]): string[] {
  return meals.filter(m => !replacingDays.includes(m.day_of_week)
    && (!m.meal_type || m.meal_type === 'dinner') && m.status !== 'skipped' && m.meal_name?.trim())
    .map(m => m.meal_name.trim());
}
