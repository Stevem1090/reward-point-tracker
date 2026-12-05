import { describe, expect, it } from 'vitest';
import {
  findRecipeDuplicate,
  normaliseRecipeName,
  normaliseRecipeUrl,
} from '../src/utils/recipeDeduplication';

const original = {
  id: '49154cb3-9d72-4b90-ab5d-5ed4cab801c1',
  name: 'Paneer, chickpea & spinach curry',
  recipe_url: 'https://www.bbcgoodfood.com/recipes/paneer-chickpea-spinach-curry',
};

describe('recipe duplicate matching', () => {
  it('reuses the original paneer curry instead of creating the November duplicate again', () => {
    expect(findRecipeDuplicate([original], {
      name: 'Paneer, chickpea & spinach curry',
      recipe_url: original.recipe_url,
    })?.id).toBe(original.id);
  });

  it('matches names regardless of capitalisation, punctuation and ampersands', () => {
    expect(normaliseRecipeName('Paneer, chickpea & spinach curry')).toBe(
      normaliseRecipeName(' paneer chickpea and SPINACH curry! '),
    );
    expect(findRecipeDuplicate([original], {
      name: ' paneer chickpea and SPINACH curry! ',
      recipe_url: null,
    })?.id).toBe(original.id);
  });

  it('matches the same web link despite www, a trailing slash and tracking parameters', () => {
    const candidateUrl = 'https://bbcgoodfood.com/recipes/paneer-chickpea-spinach-curry/?utm_source=share';
    expect(normaliseRecipeUrl(candidateUrl)).toBe(normaliseRecipeUrl(original.recipe_url));
    expect(findRecipeDuplicate([original], {
      name: 'A different extracted title',
      recipe_url: candidateUrl,
    })?.id).toBe(original.id);
  });

  it('does not merge a genuinely different recipe', () => {
    expect(findRecipeDuplicate([original], {
      name: 'Paneer tikka masala',
      recipe_url: 'https://www.bbcgoodfood.com/recipes/paneer-tikka-masala',
    })).toBeUndefined();
  });
});
