/** Missing preferences always mean half-width, including newly added tiles. */
export function normaliseFullWidthTiles(value: unknown, ids: readonly string[]): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && ids.includes(id)))];
}

export function toggleTileWidth(wide: readonly string[], id: string): string[] {
  return wide.includes(id) ? wide.filter(x => x !== id) : [...wide, id];
}
