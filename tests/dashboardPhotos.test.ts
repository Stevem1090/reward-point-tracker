import { test, expect } from 'bun:test';
import { dashboardPhotos, validateDashboardPhoto } from '../src/utils/dashboardPhotos';
import { normaliseLayout } from '../supabase/functions/_shared/annualDates';
test('photo tiles are opt-in with no defaults', () => {
  expect(dashboardPhotos(undefined)).toEqual([]);
  expect(dashboardPhotos([])).toEqual([]);
});
test('custom tiles survive reorder and hide alongside built-in tiles', () => {
  const photo = { id: 'photo:a', name: 'Family', path: 'user/a.jpg' };
  const photos = dashboardPhotos([photo, photo, { id: 'bad' }]);
  expect(photos).toEqual([photo]);
  expect(normaliseLayout(['photo:a', 'school'], ['photo:a'], ['school', 'photo:a'])).toEqual({ order: ['photo:a', 'school'], hidden: ['photo:a'] });
});
test('deleted image IDs are removed from layout', () => {
  expect(normaliseLayout(['photo:a', 'school'], ['photo:a'], ['school'])).toEqual({ order: ['school'], hidden: [] });
});
test('photo upload accepts supported images and rejects other files or oversized images', () => {
  expect(() => validateDashboardPhoto({ type: 'image/png', size: 100 })).not.toThrow();
  expect(() => validateDashboardPhoto({ type: 'text/plain', size: 100 })).toThrow('Choose a JPG');
  expect(() => validateDashboardPhoto({ type: 'image/jpeg', size: 21 * 1024 * 1024 })).toThrow('20 MB');
});