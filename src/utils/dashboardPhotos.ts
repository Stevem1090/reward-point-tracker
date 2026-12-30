export type DashboardPhoto = { id: string; name: string; path: string };
export function dashboardPhotos(value: unknown): DashboardPhoto[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.filter((p): p is DashboardPhoto => {
    if (!p || typeof p.id !== 'string' || !p.id.startsWith('photo:') ||
        typeof p.name !== 'string' || typeof p.path !== 'string' || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}
export function validateDashboardPhoto(file: Pick<File, 'type' | 'size'>) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo smaller than 20 MB.');
}