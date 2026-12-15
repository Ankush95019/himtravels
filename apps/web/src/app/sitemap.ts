import type { MetadataRoute } from 'next';
import { ROUTES } from '@/lib/data';
import { GUIDES_SEED } from '@/lib/cms-data';

const BASE = 'https://giricab.in';

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1.0, changeFrequency: 'weekly' },
  { path: '/search', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/routes', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/guides', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/fleet', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/empty-leg-deals', priority: 0.8, changeFrequency: 'daily' },
  { path: '/seat-sharing', priority: 0.8, changeFrequency: 'daily' },
  { path: '/road-status', priority: 0.8, changeFrequency: 'daily' },
  { path: '/airport-transfers', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/care-ride', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/compare', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/plan', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/whatsapp', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/business', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/support', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/policies/cancellation', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/policies/privacy', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/policies/terms', priority: 0.4, changeFrequency: 'yearly' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const statics: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${BASE}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  const routes: MetadataRoute.Sitemap = ROUTES.map((r) => ({
    url: `${BASE}/routes/${r.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: r.popular ? 0.9 : 0.7,
  }));

  const guides: MetadataRoute.Sitemap = GUIDES_SEED.map((g) => ({
    url: `${BASE}/guides/${g.slug}`,
    lastModified: g.updatedAt ? new Date(g.updatedAt) : now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...statics, ...routes, ...guides];
}
