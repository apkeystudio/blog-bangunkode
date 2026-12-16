export function coverImageUrl(cover: string, width = 1400): string {
  if (cover.startsWith('https://images.unsplash.com/')) return cover;
  return `https://images.unsplash.com/${encodeURIComponent(cover)}?auto=format&fit=crop&w=${width}&q=90`;
}
