import { createContext, useState, useContext, useEffect } from 'react';

const CartContext = createContext();
const CART_STORAGE_KEY = 'amarbazar-cart-items';
const COUPON_STORAGE_KEY = 'amarbazar-cart-coupon';

const getCartLineId = (productId, variantId, unit = 'piece') => (
  `${productId}::${variantId || 'default'}::${unit}`
);

const normalizePackageItems = (items) => items.map((item) => ({
  variantId: item.variantId,
  variantLabel: item.variantLabel,
  qty: item.qty,
  unit: item.unit,
  price: item.price,
}));

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedItems = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedItems) {
        const parsedItems = JSON.parse(savedItems);
        if (Array.isArray(parsedItems)) {
          setCartItems(parsedItems.map((item) => {
            const productId = item._id || item.id;
            const variantId = item.variantId || item.variant_id;
            const unit = item.unit || 'piece';
            return { ...item, cartLineId: item.cartLineId || getCartLineId(productId, variantId, unit) };
          }));
        }
      }
      const savedCoupon = window.localStorage.getItem(COUPON_STORAGE_KEY);
      if (savedCoupon) setAppliedCoupon(JSON.parse(savedCoupon));
    } catch (error) {
      console.error('Saved cart could not be restored:', error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.error('Cart could not be saved locally:', error);
    }
  }, [cartItems, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      if (appliedCoupon) window.localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      else window.localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch (error) {
      console.error('Coupon could not be saved locally:', error);
    }
  }, [appliedCoupon, isHydrated]);

  const addToCart = (product, quantity = 1, options = {}) => {
    const productId = product._id || product.id;
    if (options.isPackage && Array.isArray(options.packageItems) && options.packageItems.length > 0) {
      const packageId = globalThis.crypto?.randomUUID?.()
        || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setCartItems((prevItems) => [...prevItems, {
        ...product,
        id: productId,
        qty: 1,
        price: Number(options.price) || 0,
        packageBasePrice: Number(options.basePrice ?? product.price) || 0,
        unit: 'package',
        cartLineId: `${productId}::package::${packageId}`,
        isPackage: true,
        packageItems: normalizePackageItems(options.packageItems),
      }]);
      return;
    }

    const variantId = options.variantId ?? product.variantId ?? product.variant_id ?? product.selectedVariantId ?? null;
    const variantLabel = options.variantLabel ?? product.variantLabel ?? product.selectedColor ?? null;
    const unit = options.unit ?? product.unit ?? product.attributes?.unit ?? 'piece';
    const cartLineId = getCartLineId(productId, variantId, unit);
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => (
        (item.cartLineId || getCartLineId(item._id || item.id, item.variantId || item.variant_id, item.unit || 'piece')) === cartLineId
      ));
      if (existingItem) {
        return prevItems.map((item) => (
          (item.cartLineId || getCartLineId(item._id || item.id, item.variantId || item.variant_id, item.unit || 'piece')) === cartLineId
            ? { ...existingItem, qty: Number((Number(existingItem.qty) + Number(quantity)).toFixed(3)) }
            : item
        ));
      }
      return [...prevItems, {
        ...product,
        id: productId,
        price: options.price ?? product.price,
        qty: Number(quantity),
        cartLineId,
        variantId,
        variantLabel,
        unit,
      }];
    });
  };

  const decreaseQuantity = (id, quantity = 1) => {
    setCartItems((prevItems) => {
      const target = prevItems.find((item) => item.cartLineId === id)
        || prevItems.find((item) => (item._id || item.id) === id);
      if (!target) return prevItems;
      const targetLineId = target.cartLineId || getCartLineId(target._id || target.id, target.variantId || target.variant_id, target.unit || 'piece');
      return prevItems
        .map((item) => {
          const itemLineId = item.cartLineId || getCartLineId(item._id || item.id, item.variantId || item.variant_id, item.unit || 'piece');
          return itemLineId === targetLineId ? { ...item, qty: Math.max(0, Number((Number(item.qty) - Number(quantity)).toFixed(3))) } : item;
        })
        .filter((item) => Number(item.qty) > 0);
    });
  };

  const removeFromCart = (id) => {
    setCartItems((prevItems) => prevItems.filter((item) => (
      item.cartLineId !== id && (item._id || item.id) !== id
    )));
  };

  const updatePackageInCart = (cartLineId, packageItems, price) => {
    setCartItems((prevItems) => prevItems.map((item) => (
      item.cartLineId === cartLineId && item.isPackage
        ? {
            ...item,
            packageItems: normalizePackageItems(packageItems),
            price: Number(price) || 0,
          }
        : item
    )));
  };

  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
  };
  const cartCount = cartItems.reduce((total, item) => (
    total + (item.isPackage
      ? (item.packageItems || []).reduce((packageCount, packageItem) => packageCount + Number(packageItem.qty || 0), 0) * Number(item.qty || 1)
      : Number(item.qty || 0))
  ), 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        appliedCoupon,
        setAppliedCoupon,
        addToCart,
        decreaseQuantity,
        removeFromCart,
        updatePackageInCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
