import { test, expect } from 'bun:test';
import { normaliseFullWidthTiles, toggleTileWidth } from '../src/utils/dashboardLayout';
const ids = ['school', '/annual-dates', '/tasks', '/bills', '/meals', 'photo:a'];
test('every tile defaults to half width without saved choices', () => {
  expect(normaliseFullWidthTiles(undefined, ids)).toEqual([]);
  expect(normaliseFullWidthTiles({}, ids)).toEqual([]);
});
test('individual tiles including photos can stretch and shrink without changing others', () => {
  const original = ['/tasks'];
  const stretched = toggleTileWidth(original, 'photo:a');
  expect(stretched).toEqual(['/tasks', 'photo:a']);
  expect(toggleTileWidth(stretched, '/tasks')).toEqual(['photo:a']);
  expect(original).toEqual(['/tasks']);
});
test('saved widths ignore removed tiles, duplicates and malformed values; new tiles stay half width', () => {
  expect(normaliseFullWidthTiles(['school', 'school', 'removed', 2, null, 'photo:a'], ids)).toEqual(['school', 'photo:a']);
});
