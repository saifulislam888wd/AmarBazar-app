const PRODUCT_ID_PATTERN = /^(?:[a-f\d]{24}|[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i;

export const isValidProductId = (productId) => (
  PRODUCT_ID_PATTERN.test(String(productId || ''))
);
