import type { MetadataRoute } from 'next';
import { GAMES } from '@/lib/games';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vilabia.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/juegos`, changeFrequency: 'monthly', priority: 0.8 },
    ...GAMES.map((game) => ({
      url: `${SITE_URL}/juegos/${game.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
  ];
}
