import { useEffect } from 'react';
import { productAPI } from '../services/apiService';
import { isValidProductId } from '../utils/productId';

const SITE_NAME = 'AmarBazar';
const DEFAULT_DESCRIPTION = 'AmarBazar is an online marketplace for products, offers, and easy shopping in Bangladesh.';

const upsertMeta = (selector, attribute, content) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    Object.entries(attribute).forEach(([key, value]) => element.setAttribute(key, value));
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
};

const setCanonical = (url) => {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', url);
};

const setStructuredData = (data) => {
  let element = document.getElementById('amarbazar-seo-schema');
  if (!element) {
    element = document.createElement('script');
    element.id = 'amarbazar-seo-schema';
    element.type = 'application/ld+json';
    document.head.appendChild(element);
  }
  element.textContent = JSON.stringify(data);
};

export default function useDocumentSeo({ activeTab, role, categoryName }) {
  useEffect(() => {
    const sharedProductId = new URLSearchParams(window.location.search).get('product');
    const productId = sharedProductId || (activeTab || '').replace(/^product-details-/, '');
    const isProductPage = isValidProductId(productId);
    const privateTabs = ['profile', 'customer-dashboard', 'track-order', 'offers'];
    const isPrivate = Boolean(role && role !== 'customer') || privateTabs.includes(activeTab);

    let isCurrent = true;
    const canonicalUrl = isProductPage
      ? new URL(`/product/${productId}`, window.location.origin)
      : new URL('/', window.location.origin);

    const applySeo = (title, description, image, schema) => {
      if (!isCurrent) return;
      document.title = title;
      upsertMeta('meta[name="description"]', { name: 'description' }, description);
      upsertMeta('meta[name="robots"]', { name: 'robots' }, isPrivate ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
      upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
      upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
      upsertMeta('meta[property="og:type"]', { property: 'og:type' }, isProductPage ? 'product' : 'website');
      upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl.toString());
      upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, image ? 'summary_large_image' : 'summary');
      if (image) {
        upsertMeta('meta[property="og:image"]', { property: 'og:image' }, image);
        upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, image);
      }
      setCanonical(canonicalUrl.toString());
      setStructuredData(schema);
    };

    if (!isProductPage) {
      const title = categoryName ? categoryName + ' | ' + SITE_NAME : SITE_NAME + ' | Online shopping in Bangladesh';
      const description = categoryName
        ? 'Browse ' + categoryName + ' products on ' + SITE_NAME + '.'
        : DEFAULT_DESCRIPTION;
      applySeo(title, description, '', {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: canonicalUrl.origin + '/',
        potentialAction: {
          '@type': 'SearchAction',
          target: canonicalUrl.origin + '/?search={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      });
      return undefined;
    }

    const loadProductSeo = async () => {
      try {
        const { data: product } = await productAPI.getById(productId);
        if (!isCurrent || !product) return;
        const image = product.images?.[0] || product.colorVariants?.[0]?.images?.[0] || '';
        const description = product.description?.trim() || ('Buy ' + product.name + ' from ' + SITE_NAME + '.');
        const availability = Number(product.stock) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock';
        applySeo(product.name + ' | ' + SITE_NAME, description, image, {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description,
          image: image ? [image] : undefined,
          sku: product.sku || undefined,
          brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
          aggregateRating: Number(product.reviewsCount) > 0
            ? { '@type': 'AggregateRating', ratingValue: Number(product.rating || 0), reviewCount: Number(product.reviewsCount) }
            : undefined,
          offers: {
            '@type': 'Offer',
            url: canonicalUrl.toString(),
            priceCurrency: 'BDT',
            price: Number(product.price || 0),
            availability,
            itemCondition: 'https://schema.org/NewCondition',
          },
        });
      } catch {
        applySeo(SITE_NAME + ' | Product', DEFAULT_DESCRIPTION, '', {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME,
          url: canonicalUrl.origin + '/',
        });
      }
    };

    loadProductSeo();
    return () => { isCurrent = false; };
  }, [activeTab, categoryName, role]);
}