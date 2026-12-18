import { getSiteUrl } from '../lib/seo';

export default function robots() {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/admin/',
        '/profile/',
        '/cart/',
        '/checkout/',
        '/track-order/',
        '/Customer/login',
        '/Customer/signup',
        `/${(process.env.NEXT_PUBLIC_ADMIN_LOGIN_PATH || process.env.ADMIN_LOGIN_PATH || 'auth/admin/login/admin-entry-v1').replace(/^\/+|\/+$/g, '')}`,
      ],
    },
    sitemap: new URL('/sitemap.xml', siteUrl).toString(),
  };
}
