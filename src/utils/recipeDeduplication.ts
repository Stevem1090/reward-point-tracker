export interface RecipeIdentity {
  name: string;
  recipe_url: string | null;
}

export function normaliseRecipeName(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normaliseRecipeUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    url.hash = '';
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    url.pathname = url.pathname.replace(/\/+$/, '') || '/';
    [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
    ].forEach((key) => url.searchParams.delete(key));
    url.searchParams.sort();
    return url.toString();
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

/** Match a canonical web link first, then a normalised recipe name. */
export function findRecipeDuplicate<T extends RecipeIdentity>(
  recipes: T[],
  candidate: RecipeIdentity,
): T | undefined {
  const candidateUrl = normaliseRecipeUrl(candidate.recipe_url);
  if (candidateUrl) {
    const urlMatch = recipes.find(
      (recipe) => normaliseRecipeUrl(recipe.recipe_url) === candidateUrl,
    );
    if (urlMatch) return urlMatch;
  }

  const candidateName = normaliseRecipeName(candidate.name);
  if (!candidateName) return undefined;

  return recipes.find(
    (recipe) => normaliseRecipeName(recipe.name) === candidateName,
  );
}
