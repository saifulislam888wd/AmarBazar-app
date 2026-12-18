import { useMemo } from 'react';

const shuffleProducts = (products) => {
  const shuffled = [...products];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
};

export default function useHomeProducts(products) {
  const orderedProducts = useMemo(() => shuffleProducts(products), [products]);
  const popularProducts = useMemo(() => (
    [...products].sort((a, b) => {
      const orderA = Number(a.orderCount || a.soldCount || a.totalSold || 0);
      const orderB = Number(b.orderCount || b.soldCount || b.totalSold || 0);
      return orderB - orderA;
    })
  ), [products]);

  return { orderedProducts, popularProducts };
}
