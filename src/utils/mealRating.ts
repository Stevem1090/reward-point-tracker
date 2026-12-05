export function isValidMealRating(rating: number): boolean {
  return Number.isFinite(rating) && rating >= 1 && rating <= 5 && Number.isInteger(rating * 2);
}

export function tapStarRating(currentRating: number | null, star: number): number {
  if (currentRating === star) return star > 1 ? star - 0.5 : 0;
  if (currentRating === star - 0.5) return 0;
  return star;
}

export function scrubMealRating(fraction: number): number {
  const clamped = Math.min(1, Math.max(0, fraction));
  return Math.min(5, Math.max(1, Math.ceil(clamped * 10) / 2));
}

export function stepMealRating(rating: number | null, direction: number): number {
  return Math.min(5, Math.max(1, (rating || 1) + direction * 0.5));
}
