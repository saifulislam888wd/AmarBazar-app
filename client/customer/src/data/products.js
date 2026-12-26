export const PRODUCT_SNAPSHOT_STORAGE_KEY = 'amarBazarProductSnapshot';
export const PRODUCT_SNAPSHOT_TTL = 10 * 60 * 1000;

export const readCachedProductSnapshot = (key = 'home') => {
  if (typeof window === 'undefined') return [];
  try {
    const entry = JSON.parse(localStorage.getItem(`${PRODUCT_SNAPSHOT_STORAGE_KEY}:${key}`));
    if (
      entry
      && Array.isArray(entry.products)
      && Date.now() - entry.savedAt <= PRODUCT_SNAPSHOT_TTL
    ) {
      return entry.products;
    }
  } catch (error) {
    console.warn('Product snapshot could not be read:', error);
  }
  return [];
};

export const saveCachedProductSnapshot = (key = 'home', products) => {
  if (typeof window === 'undefined' || !Array.isArray(products)) return;
  try {
    localStorage.setItem(`${PRODUCT_SNAPSHOT_STORAGE_KEY}:${key}`, JSON.stringify({
      savedAt: Date.now(),
      products,
    }));
  } catch (error) {
    console.warn('Product snapshot could not be saved:', error);
  }
};

export const groupCachedProductsByCategory = (products) => {
  const groups = {};
  (Array.isArray(products) ? products : []).forEach((product) => {
    const categoryId = String(product.category_id || product.categoryId || product.category?._id || product.category?.id || product.category || 'uncategorized');
    if (!groups[categoryId]) groups[categoryId] = [];
    groups[categoryId].push(product);
  });
  return groups;
};
