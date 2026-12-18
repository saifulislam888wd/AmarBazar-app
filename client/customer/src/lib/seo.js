const DEFAULT_SITE_URL = 'http://localhost:3000';
const DEFAULT_API_URL = 'http://localhost:8000/api';

export const getSiteUrl = () => new URL(import.meta.env.NEXT_PUBLIC_SITE_URL || import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL);

export const getApiBaseUrl = () => (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.NEXT_PUBLIC_API_BASE_URL ||
  DEFAULT_API_URL
).replace(/\/+$/, '');

export async function fetchProduct(productId) {
  const response = await fetch(`${getApiBaseUrl()}/catalog/products/${encodeURIComponent(productId)}`, {
    cache: 'no-store',
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Product API request failed with status ${response.status}`);
  }

  const payload = await response.json();
  const product = payload?.data ?? payload;
  if (!product || typeof product !== 'object' || Array.isArray(product)) {
    throw new Error('Product API returned an invalid response');
  }

  const attributes = product.attributes || {};
  const productIdValue = product.id || product._id;
  const images = attributes.images?.length
    ? attributes.images
    : (product.image_url ? [product.image_url] : []);

  return {
    ...attributes,
    ...product,
    id: productIdValue,
    _id: product._id || productIdValue,
    brand: typeof product.brand === 'object' ? product.brand?.name || '' : product.brand || '',
    images,
    compareAtPrice: attributes.compareAtPrice ?? product.compareAtPrice,
    highlights: attributes.highlights || product.highlights || [],
    specifications: attributes.specifications || product.specifications || [],
    colorVariants: attributes.colorVariants || product.colorVariants || [],
  };
}

export async function fetchAllProductsForSitemap() {
  const products = [];
  let page = 1;

  while (true) {
    const url = new URL(`${getApiBaseUrl()}/catalog/products`);
    url.searchParams.set('page', String(page));

    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Product sitemap API request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const pageProducts = Array.isArray(payload) ? payload : payload.data || payload.products;
    if (!Array.isArray(pageProducts)) {
      throw new Error('Product sitemap API returned an invalid response');
    }

    products.push(...pageProducts);
    const pageCount = Number(payload.last_page ?? payload.pages);
    if ((pageCount && page >= pageCount) || (!pageCount && pageProducts.length < 100)) break;
    page += 1;
  }

  return products;
}
