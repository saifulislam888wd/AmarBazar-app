import { getSiteUrl } from '../lib/seo';

export default function robots() {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/profile/',
        '/cart',
        '/checkout/',
        '/track-order/',
        '/Checkout',
        '/Customer/login',
        '/Customer/signup',
      ],
    },
    sitemap: new URL('/sitemap.xml', siteUrl).toString(),
  };
}
