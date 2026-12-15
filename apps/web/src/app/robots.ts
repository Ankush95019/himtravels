import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Transactional / private surfaces — keep out of search indexes.
      disallow: ['/admin/', '/driver', '/trip', '/my-bookings', '/book'],
    },
    sitemap: 'https://giricab.in/sitemap.xml',
    host: 'https://giricab.in',
  };
}
