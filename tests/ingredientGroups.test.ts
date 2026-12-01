import { describe, it, expect } from 'vitest';
import { groupIngredients, scaleIngredients } from '../src/utils/scaleIngredients';

describe('ingredient groups', () => {
  it('keeps duplicates in their own sections, in order', () => {
    const sections = groupIngredients([
      { quantity: '40', unit: 'ml', name: 'Light soy sauce', group: 'For the sauce' },
      { quantity: '1', unit: 'tbsp', name: 'Light soy sauce', group: 'For the noodles' },
    ]);
    expect(sections.map(s => s.group)).toEqual(['For the sauce', 'For the noodles']);
  });
  it('ungrouped recipes are one untitled section', () => {
    const sections = groupIngredients([{ quantity: '1', unit: '', name: 'Egg' }, { quantity: '2', unit: '', name: 'Onion' }]);
    expect(sections).toHaveLength(1);
    expect(sections[0].group).toBeNull();
  });
  it('scaling keeps the group', () => {
    const [ing] = scaleIngredients([{ quantity: '2', unit: '', name: 'Egg', group: 'Batter' }], 2, 4);
    expect(ing).toEqual({ quantity: '4', unit: '', name: 'Egg', group: 'Batter' });
  });
});
