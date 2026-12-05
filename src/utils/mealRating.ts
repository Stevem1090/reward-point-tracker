export function isValidMealRating(rating: number): boolean {
  return Number.isFinite(rating) && rating >= 1 && rating <= 5 && Number.isInteger(rating * 2);
}

export function ratingAtStar(star: number, fraction: number): number {
  return Math.max(1, star - (fraction < 0.5 ? 0.5 : 0));
}

export function stepMealRating(rating: number | null, direction: number): number {
  return Math.min(5, Math.max(1, (rating || 1) + direction * 0.5));
}
