import { fetchAllProductsForSitemap, getSiteUrl } from '../lib/seo';
import { isValidProductId } from '../utils/productId';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const products = await fetchAllProductsForSitemap();

  return [
    {
      url: new URL('/', siteUrl).toString(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...products
      .filter((product) => isValidProductId(product._id || product.id))
      .map((product) => ({
        url: new URL(`/product/${product._id || product.id}`, siteUrl).toString(),
        lastModified: product.updatedAt ? new Date(product.updatedAt) : undefined,
        changeFrequency: 'weekly',
        priority: 0.8,
      })),
  ];
}
