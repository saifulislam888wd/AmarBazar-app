export const getProductDiscountPercentage = (product) => {
  const savedPercentage = product?.discount_percentage;
  if (savedPercentage !== undefined && savedPercentage !== null && Number.isFinite(Number(savedPercentage))) {
    return Math.max(0, Math.round(Number(savedPercentage)));
  }

  const marketPrice = Number(product?.compareAtPrice ?? product?.attributes?.compareAtPrice);
  const price = Number(product?.price);
  if (!Number.isFinite(marketPrice) || !Number.isFinite(price) || marketPrice <= price || marketPrice <= 0) {
    return 0;
  }

  return Math.round(((marketPrice - price) / marketPrice) * 100);
};
