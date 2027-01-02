'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { brandAPI, categoryAPI, productAPI, wishlistAPI } from '../services/apiService';
import MasterLayout from '../Layout/MasterLayout';
import HomeLandingPage from './homepage/HomeLandingPage';
import ProductDetails from './catalog/ProductDetails';
import Login from '../components/(storefront)/(auth)/login/login';
import Register from '../components/(storefront)/(auth)/register/register';
import ForgotPassword from '../components/(storefront)/(auth)/forgot-pass/forgot-password';
import CustomerProfile from '../../../shared/ui/components/(storefront)/CustomerProfile/CustomerProfile';
import CustomerOrders from './Customer/CustomerOrders';
import CustomerDashboard from './Customer/CustomerDashboard';
import GiftOffers, { GiftOfferDetailsPage } from '../components/(storefront)/AllProductsSee/GiftOffers';
import {
  buildCategoryTree,
  findCategoryRecursive,
  getCategoryIdFromTab,
  nestedCategories,
  readCachedCategoryTree,
  saveCachedCategoryTree,
} from '../data/categories';
import { getNextHistory, getPreviousHistory } from '../utils/navigationHistory';
import useDocumentSeo from '../hooks/useDocumentSeo';
import { isValidProductId } from '../utils/productId';
import {
  groupCachedProductsByCategory,
  readCachedProductSnapshot,
  saveCachedProductSnapshot,
} from '../data/products';

const getAllCategoryIdsRecursive = (categoryNode) => {
  if (!categoryNode) return [];
  const categoryId = categoryNode.id || categoryNode._id;
  let ids = categoryId ? [categoryId] : [];
  
  if (categoryNode.children && categoryNode.children.length > 0) {
    categoryNode.children.forEach(child => {
      ids = [...ids, ...getAllCategoryIdsRecursive(child)];
    });
  }
  return ids;
};

const findCategoryPath = (nodes, targetId, ancestors = []) => {
  for (const category of nodes) {
    const path = [...ancestors, category];
    if (String(category.id || category._id) === String(targetId)) return path;
    const childPath = findCategoryPath(category.children || [], targetId, path);
    if (childPath.length > 0) return childPath;
  }
  return [];
};

const NAVIGATION_STORAGE_PREFIX = 'amarBazarNavigation';
const PRODUCT_CACHE_STORAGE_PREFIX = 'amarBazarCatalog';
const PRODUCT_CACHE_TTL = 10 * 60 * 1000;

const readPersistedCatalog = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    const entry = JSON.parse(localStorage.getItem(`${PRODUCT_CACHE_STORAGE_PREFIX}:${key}`));
    if (!entry || !Array.isArray(entry.products) || Date.now() - entry.savedAt > PRODUCT_CACHE_TTL) return null;
    return entry.products;
  } catch {
    return null;
  }
};

const savePersistedCatalog = (key, products) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${PRODUCT_CACHE_STORAGE_PREFIX}:${key}`, JSON.stringify({
      savedAt: Date.now(),
      products,
    }));
  } catch {
    // Storage can be unavailable or full; the in-memory cache still works.
  }
};

const getWishlistSessionId = () => {
  if (typeof window === 'undefined') return '';

  let sessionId = window.localStorage.getItem('amarBazarSessionId');
  if (!sessionId) {
    sessionId = window.crypto.randomUUID();
    window.localStorage.setItem('amarBazarSessionId', sessionId);
  }
  return sessionId;
};

const getNavigationScope = (user) => {
  const identity = user?._id || user?.id || user?.email || 'guest';
  return `${user?.role || 'guest'}:${identity}`;
};

const getNavigationStorageKey = (user) => (
  `${NAVIGATION_STORAGE_PREFIX}:${getNavigationScope(user)}`
);

const getTabFromUrl = () => {
  if (typeof window === 'undefined') return '';
  if (window.location.pathname.replace(/\/+$/, '') === '/cart') return 'cart';
  return new URLSearchParams(window.location.search).get('tab') || '';
};

const setTabInUrl = (tab, method = 'pushState') => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (tab === 'cart') {
    url.pathname = '/cart';
    url.searchParams.delete('tab');
  } else {
    if (url.pathname.replace(/\/+$/, '') === '/cart') url.pathname = '/';
    if (tab) url.searchParams.set('tab', tab);
    else url.searchParams.delete('tab');
  }
  window.history[method]({ ...(window.history.state || {}), appTab: tab || '' }, '', url);
};

const getSavedNavigation = (user) => {
  const defaultTab = 'home';
  const urlTab = getTabFromUrl();

  if (typeof window === 'undefined') {
    return { activeTab: defaultTab, history: [defaultTab] };
  }

  if (!urlTab && window.location.pathname === '/') {
    return { activeTab: defaultTab, history: [defaultTab] };
  }

  try {
    const savedNavigation = JSON.parse(localStorage.getItem(getNavigationStorageKey(user)));
    const savedHistory = Array.isArray(savedNavigation?.history)
      ? savedNavigation.history.filter((tab) => typeof tab === 'string' && tab)
      : [];
    const savedTab = typeof savedNavigation?.activeTab === 'string' ? savedNavigation.activeTab : '';

    const stateTab = typeof window.history.state?.appTab === 'string' ? window.history.state.appTab : '';
    const candidateTab = urlTab || stateTab || savedTab;
    // A guest placeholder can be written before auth storage has hydrated; don't
    // let that placeholder replace an admin's saved workspace on reload.
    if (candidateTab) {
      const restoredHistory = candidateTab !== savedTab
        ? getNextHistory(savedHistory.length ? savedHistory : [defaultTab], candidateTab)
        : savedHistory;
      return {
        activeTab: candidateTab,
        history: restoredHistory.length > 0 ? restoredHistory : [candidateTab],
      };
    }
  } catch (error) {
    console.warn('Saved navigation could not be restored:', error);
  }

  if (urlTab) return { activeTab: urlTab, history: [defaultTab, urlTab] };
  return { activeTab: defaultTab, history: [defaultTab] };
};

const AppContent = () => {
  const { user, isAuthInitialized } = useAuth();
  const { addToCart, decreaseQuantity, removeFromCart, cartItems, setAppliedCoupon, setIsCartOpen } = useCart();

  const [activeTab, setActiveTab] = useState('home');
  const [history, setHistory] = useState(['home']);
  const [navigationScope, setNavigationScope] = useState(() => getNavigationScope(user));
  const [navigationInitialized, setNavigationInitialized] = useState(false);

  const [products, setProducts] = useState(() => readCachedProductSnapshot('home'));
  const [productsByCategory, setProductsByCategory] = useState(() =>
    groupCachedProductsByCategory(readCachedProductSnapshot('home')),
  );
  const [categories, setCategories] = useState(() => readCachedCategoryTree());
  const [availableBrands, setAvailableBrands] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [wishlistItems, setWishlistItems] = useState([]);
  const productCache = useRef(new Map());
  const bootstrapRequestRef = useRef(true);
  const snapshotLoadedRef = useRef(false);
  const snapshotProductsRef = useRef([]);
  const [productFilters, setProductFilters] = useState({ minPrice: '', maxPrice: '', brand: '', minRating: '', inStockOnly: false });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authView, setAuthView] = useState('login');
  const openAuthModal = () => {
    setAuthView('login');
    setShowAuthModal(true);
  };
  const [sharedProductId, setSharedProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDetailsModal, setProductDetailsModal] = useState(null);
  const [selectedGift, setSelectedGift] = useState(null);
  const sessionId = getWishlistSessionId();

  const activeCategoryId = getCategoryIdFromTab(
    activeTab,
    categories.length > 0 ? categories : nestedCategories,
  );
  const categoriesSource = categories.length > 0 ? categories : nestedCategories;
  const currentCategory = findCategoryRecursive(categoriesSource, activeCategoryId);

  useDocumentSeo({ activeTab, role: user?.role, categoryName: currentCategory?.name });

  const fetchProducts = async (categoryQuery = '', signal) => {
    if (productCache.current.has(categoryQuery)) {
      setProducts(productCache.current.get(categoryQuery));
      setIsLoading(false);
    } else {
      let persistedProducts = null;
      if (categoryQuery) {
        const categoryIds = categoryQuery.split(',').filter(Boolean);
        const groupedProducts = categoryIds.flatMap((categoryId) => productsByCategory[categoryId] || []);
        const uniqueGroupedProducts = [...new Map(
          groupedProducts.map((product) => [String(product._id || product.id), product]),
        ).values()];
        if (uniqueGroupedProducts.length > 0) persistedProducts = uniqueGroupedProducts;
      }
      persistedProducts = persistedProducts || readPersistedCatalog(categoryQuery || 'home');
      if (persistedProducts) {
        productCache.current.set(categoryQuery, persistedProducts);
        setProducts(persistedProducts);
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    }

    if (snapshotLoadedRef.current) {
      let snapshotProducts;
      if (!categoryQuery) {
        snapshotProducts = snapshotProductsRef.current;
      } else {
        const categoryIds = categoryQuery.split(',').filter(Boolean);
        snapshotProducts = [...new Map(
          categoryIds
            .flatMap((categoryId) => productsByCategory[categoryId] || [])
            .map((product) => [String(product._id || product.id), product]),
        ).values()];
      }
      productCache.current.set(categoryQuery, snapshotProducts);
      setProducts(snapshotProducts);
      setIsLoading(false);
      return;
    }

    try {
      const { data } = await productAPI.getAll('', categoryQuery, 1, { signal });
      const loadedProducts = data.products || data || [];
      productCache.current.set(categoryQuery, loadedProducts);
      savePersistedCatalog(categoryQuery || 'home', loadedProducts);
      saveCachedProductSnapshot(categoryQuery || 'home', loadedProducts);
      setProducts(loadedProducts);
    } catch (error) {
      if (error.name !== 'CanceledError') {
        console.error('প্রোডাক্ট ডাটা লোড করতে সমস্যা হয়েছে!', error);
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    if (!user || user.role === 'customer') {
      if (bootstrapRequestRef.current && !snapshotLoadedRef.current) {
        return () => controller.abort();
      }
      if (activeTab === 'all-categories') {
        setIsLoading(false);
      } else if (activeTab === 'home' || activeTab === 'popular-products' || activeTab === 'all-products') {
        if (bootstrapRequestRef.current) return () => controller.abort();
        fetchProducts('', controller.signal);
      } else if (currentCategory) {
        const allIds = getAllCategoryIdsRecursive(currentCategory);
        fetchProducts(allIds.join(','), controller.signal);
      } else if (activeCategoryId && !activeTab.startsWith('product-details-')) {
        fetchProducts(activeCategoryId, controller.signal);
      }
    }
    return () => controller.abort();
  }, [activeTab, activeCategoryId, user, currentCategory]);

  const activeCategoryQuery = currentCategory
    ? getAllCategoryIdsRecursive(currentCategory).join(',')
    : (activeCategoryId || '');

  useEffect(() => {
    let isCurrent = true;
    const loadBrands = async () => {
      try {
        const { data } = await brandAPI.getAll(activeCategoryQuery);
        if (isCurrent) setAvailableBrands(data?.brands || []);
      } catch (error) {
        console.error('Brand list could not be loaded:', error);
        if (isCurrent) setAvailableBrands([]);
      }
    };
    if (bootstrapRequestRef.current) {
      return () => { isCurrent = false; };
    }
    loadBrands();
    setProductFilters((current) => current.brand ? { ...current, brand: '' } : current);
    return () => { isCurrent = false; };
  }, [activeCategoryQuery]);
  useEffect(() => {
    const controller = new AbortController();
    let isCurrent = true;
    bootstrapRequestRef.current = true;
    setIsLoading(false);

    const loadBootstrap = async () => {
        try {
          const snapshotResponse = await productAPI.getSnapshot({ signal: controller.signal });
          if (!isCurrent) return;

          const snapshotProducts = snapshotResponse.data.products || [];
          const snapshotGroups = snapshotResponse.data.productsByCategory || {};
          if (snapshotProducts.length === 0) {
            throw new Error('Product snapshot is empty; falling back to the catalog API.');
          }

          snapshotProductsRef.current = snapshotProducts;
          snapshotLoadedRef.current = true;
          setProductsByCategory(snapshotGroups);
          try {
            const { data } = await categoryAPI.getAll({ signal: controller.signal });
            if (isCurrent) {
              const categoryTree = buildCategoryTree(data || []);
              setCategories(categoryTree);
              saveCachedCategoryTree(categoryTree);
            }
          } catch (categoryError) {
            if (categoryError.name !== 'CanceledError') {
              console.error('ক্যাটাগরি ডাটাবেজ API থেকে লোড করা যায়নি:', categoryError);
            }
          }
          setProducts(snapshotProducts);
          productCache.current.set('', snapshotProducts);
          savePersistedCatalog('home', snapshotProducts);
          saveCachedProductSnapshot('home', snapshotProducts);
          bootstrapRequestRef.current = false;
          setIsLoading(false);
          return;
        } catch (snapshotError) {
          if (snapshotError.name !== 'CanceledError') {
            console.warn('Static catalog snapshot unavailable; falling back to database API:', snapshotError);
          }
        }

      try {
        const response = await productAPI.getBootstrap({ signal: controller.signal });
        if (!isCurrent) return;
        bootstrapRequestRef.current = false;

        const bootstrap = response.data.data || {};
        const loadedCategories = bootstrap.categories || [];
        const loadedProducts = bootstrap.products?.data || [];

        const categoryTree = buildCategoryTree(loadedCategories);
        setCategories(categoryTree);
        saveCachedCategoryTree(categoryTree);
        setAvailableBrands(bootstrap.brands || []);
        setProducts(loadedProducts);
        productCache.current.set('', loadedProducts);
        savePersistedCatalog('home', loadedProducts);
        saveCachedProductSnapshot('home', loadedProducts);
        setIsLoading(false);
        try {
          const snapshotResponse = await productAPI.getSnapshot({ signal: controller.signal });
          const snapshotProducts = snapshotResponse.data.products || [];
          setProductsByCategory(snapshotResponse.data.productsByCategory || {});
          if (snapshotProducts.length > 0) {
            setProducts(snapshotProducts);
            productCache.current.set('', snapshotProducts);
            savePersistedCatalog('home', snapshotProducts);
            saveCachedProductSnapshot('home', snapshotProducts);
          }
        } catch (snapshotError) {
          if (snapshotError.name !== 'CanceledError') {
            console.warn('একক প্রোডাক্ট snapshot লোড করা যায়নি:', snapshotError);
          }
        }
      } catch (error) {
        if (error.name !== 'CanceledError' && isCurrent) {
          bootstrapRequestRef.current = false;
          console.error('হোম ক্যাটালগ লোড করতে সমস্যা হয়েছে:', error);
          await fetchProducts('', controller.signal);
          try {
            const { data } = await categoryAPI.getAll();
            if (isCurrent) {
              const categoryTree = buildCategoryTree(data || []);
              setCategories(categoryTree);
              saveCachedCategoryTree(categoryTree);
            }
          } catch (categoryError) {
            console.error('ক্যাটাগরি লোড করতে সমস্যা হয়েছে:', categoryError);
          }
          try {
            const { data } = await brandAPI.getAll();
            if (isCurrent) setAvailableBrands(data?.brands || []);
          } catch (brandError) {
            console.error('Brand list could not be loaded:', brandError);
          }
        }
      }
    };

    loadBootstrap();
    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const updateSharedProduct = () => {
      setSharedProductId(new URLSearchParams(window.location.search).get('product') || '');
    };

    updateSharedProduct();
    window.addEventListener('popstate', updateSharedProduct);
    return () => window.removeEventListener('popstate', updateSharedProduct);
  }, []);

  useEffect(() => {
    if (!isAuthInitialized) return;
    const nextNavigationScope = getNavigationScope(user);
    const savedNavigation = getSavedNavigation(user);
    setNavigationScope(nextNavigationScope);
    setActiveTab(savedNavigation.activeTab);
    setHistory(savedNavigation.history);
    setNavigationInitialized(true);
  }, [user, isAuthInitialized]);

  useEffect(() => {
    if (!isAuthInitialized || !navigationInitialized || !activeTab) return;
    if (!getTabFromUrl() && window.history.state?.appTab === activeTab) return;
    setTabInUrl(activeTab, 'replaceState');
  }, [activeTab, isAuthInitialized, navigationInitialized]);

  useEffect(() => {
    if (!isAuthInitialized || !navigationInitialized) return;
    if (navigationScope !== getNavigationScope(user) || typeof window === 'undefined') return;

    try {
      localStorage.setItem(getNavigationStorageKey(user), JSON.stringify({ activeTab, history }));
    } catch (error) {
      console.warn('Navigation could not be saved:', error);
    }
  }, [activeTab, history, isAuthInitialized, navigationInitialized, navigationScope, user]);

  useEffect(() => {
    if (activeTab === 'track-order' && user?.role !== 'customer') {
      setActiveTab('home');
      setHistory(['home']);
    }
  }, [activeTab, user?.role]);

  useEffect(() => {
    const loadWishlist = async () => {
      try {
        const { data } = await wishlistAPI.getBySession(sessionId);
        setWishlistItems(data.items || []);
      } catch (error) {
        console.error('Wishlist load failed:', error);
      }
    };

    if (sessionId) {
      loadWishlist();
    }
  }, [sessionId]);

  const navigateTo = useCallback((tab) => {
    if (!tab || tab === activeTab) return;

    const nextHistory = getNextHistory(history, tab);
    setTabInUrl(tab);
    setActiveTab(tab);
    setHistory(nextHistory);
    try {
      window.localStorage.setItem(getNavigationStorageKey(user), JSON.stringify({ activeTab: tab, history: nextHistory }));
    } catch (error) {
      console.warn('Navigation could not be saved:', error);
    }
  }, [activeTab, history, user]);

  const navigateToBreadcrumb = useCallback((tab) => {
    navigateTo(tab);
  }, [navigateTo]);

  const openProductDetails = useCallback((product) => {
    const productId = product?._id || product?.id;
    if (!productId) return;

    setSelectedProduct(product);
    navigateTo(`product-details-${productId}`);
  }, [navigateTo]);

  const openGiftDetails = useCallback((gift) => {
    const giftId = gift?._id || gift?.id;
    if (!giftId) return;

    setSelectedGift(gift);
    navigateTo(`gift-details-${giftId}`);
  }, [navigateTo]);

  const toggleWishlist = async (product) => {
    const productId = product?._id || product?.id;
    if (!productId || !sessionId) return;

    try {
      const { data } = await wishlistAPI.toggle(sessionId, productId);
      setWishlistItems(data.items || []);
    } catch (error) {
      console.error('Wishlist update failed:', error);
    }
  };

  const handleBack = useCallback(() => {
    const defaultTab = 'home';

    setHistory((prev) => {
      const nextHistory = getPreviousHistory(prev, defaultTab);
      const previousTab = nextHistory[nextHistory.length - 1] || defaultTab || 'home';
      setTabInUrl(previousTab, 'replaceState');
      setActiveTab(previousTab);
      return nextHistory;
    });
  }, []);

  useEffect(() => {
    const restoreTabFromUrl = (event) => {
      const urlTab = event.state?.appTab || getTabFromUrl();
      if (urlTab) {
        setActiveTab(urlTab);
        setHistory((previous) => getNextHistory(previous, urlTab));
        if (getTabFromUrl()) setTabInUrl(urlTab, 'replaceState');
        return;
      }

      setHistory((previous) => {
        const next = getPreviousHistory(previous, 'home');
        setActiveTab(next[next.length - 1] || 'home');
        return next;
      });
    };

    window.addEventListener('popstate', restoreTabFromUrl);
    return () => window.removeEventListener('popstate', restoreTabFromUrl);
  }, []);

  // A shared product link must work regardless of the viewer's currently
  // saved dashboard tab or role.
  const sharedProductIsValid = isValidProductId(sharedProductId);
  const closeSharedProduct = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete('product');
    window.history.replaceState({}, '', url);
    setSharedProductId('');
    navigateTo('home');
  }, [navigateTo]);

  const breadcrumbItems = useMemo(() => {
    const home = {
      label: 'হোম',
      href: '/',
      onClick: () => {
        if (sharedProductIsValid) {
          closeSharedProduct();
        } else {
          navigateToBreadcrumb('home');
        }
      },
    };
    const categoryItems = (categoryId) => findCategoryPath(categoriesSource, categoryId)
      .map((category) => {
        const id = category.id || category._id;
        const tab = `prod-${id}`;
        return {
          label: category.name,
          href: `?tab=${encodeURIComponent(tab)}`,
          onClick: () => navigateToBreadcrumb(tab),
        };
      });
    const detailsTab = sharedProductIsValid
      ? `product-details-${sharedProductId}`
      : activeTab;

    if (detailsTab.startsWith('product-details-')) {
      const productId = detailsTab.slice('product-details-'.length).split('?')[0];
      const product = [selectedProduct, ...products].find(
        (item) => String(item?._id || item?.id) === String(productId),
      );
      const categoryId = product?.category_id || product?.category?.id || product?.category?._id;

      return [
        home,
        ...categoryItems(categoryId),
        { label: product?.name || 'প্রোডাক্টের বিবরণ' },
      ];
    }

    if (detailsTab.startsWith('gift-details-')) {
      const giftId = detailsTab.slice('gift-details-'.length);
      const gift = String(selectedGift?._id || selectedGift?.id) === String(giftId)
        ? selectedGift
        : null;
      return [
        home,
        {
          label: 'গিফট অফার',
          href: '?tab=offers',
          onClick: () => navigateToBreadcrumb('offers'),
        },
        { label: gift?.title || gift?.name || 'অফারের বিবরণ' },
      ];
    }

    if (detailsTab === 'home') return [];

    const categoryId = getCategoryIdFromTab(detailsTab, categoriesSource);
    if (categoryId) {
      const path = categoryItems(categoryId);
      if (path.length > 0) return [home, ...path];
    }

    if (detailsTab.startsWith('search-results')) {
      const query = new URLSearchParams(detailsTab.split('?')[1] || '').get('q');
      return [home, { label: query ? `অনুসন্ধান: ${query}` : 'অনুসন্ধানের ফলাফল' }];
    }

    const pageLabels = {
      'popular-products': 'জনপ্রিয় পণ্য',
      'all-products': 'সকল পণ্য',
      'all-categories': 'সকল ক্যাটাগরি',
      wishlist: 'পছন্দের তালিকা',
      offers: 'গিফট অফার',
      profile: 'আমার প্রোফাইল',
      'customer-dashboard': 'আমার ড্যাশবোর্ড',
      'track-order': 'অর্ডার ট্র্যাকিং',
    };
    return [home, { label: pageLabels[detailsTab] || 'পৃষ্ঠা' }];
  }, [
    activeTab,
    categoriesSource,
    closeSharedProduct,
    navigateToBreadcrumb,
    products,
    selectedGift,
    selectedProduct,
    sharedProductId,
    sharedProductIsValid,
  ]);

  const maxProductPrice = useMemo(() => Math.ceil(products.reduce((maximum, product) => Math.max(maximum, Number(product.price) || 0), 1)), [products]);

  const displayedProducts = useMemo(() => products.filter((product) => {
    const price = Number(product.price) || 0;
    const rating = Number(product.rating ?? product.averageRating ?? product.ratingsAverage ?? 0);
    const stock = Number(product.stock ?? product.countInStock ?? 0);

    return (!productFilters.minPrice || price >= Number(productFilters.minPrice)) &&
      (!productFilters.maxPrice || price <= Number(productFilters.maxPrice)) &&
      (!productFilters.brand || product.brand === productFilters.brand) &&
      (!productFilters.minRating || rating >= Number(productFilters.minRating)) &&
      (!productFilters.inStockOnly || stock > 0);
  }), [products, productFilters]);

  // যদি ট্যাবটি 'product-details-[id]' হয়, তবে সরাসরি ProductDetails কম্পোনেন্ট রেন্ডার হবে
  if (activeTab.startsWith('product-details-') || activeTab.startsWith('gift-details-') || sharedProductIsValid) {
    const isGiftDetails = activeTab.startsWith('gift-details-');
    const productRoute = activeTab.replace('product-details-', '');
    const [productRouteId, productRouteQuery = ''] = productRoute.split('?');
    const productReviewId = new URLSearchParams(productRouteQuery).get('review') || '';
    const productId = sharedProductIsValid ? sharedProductId : productRouteId;
    const giftId = activeTab.replace('gift-details-', '');
    return (
      <MasterLayout activeTab={activeTab} setActiveTab={navigateTo} breadcrumbItems={breadcrumbItems} wishlistCount={wishlistItems.length} onOpenAuth={openAuthModal} categories={categories.length > 0 ? categories : nestedCategories} handleBack={handleBack} productFilters={productFilters} setProductFilters={setProductFilters} brands={availableBrands} maxProductPrice={maxProductPrice}>
        {isGiftDetails ? (
          <GiftOfferDetailsPage
            key={giftId}
            gift={selectedGift && String(selectedGift._id || selectedGift.id) === String(giftId) ? selectedGift : undefined}
            giftId={giftId}
            addToCart={addToCart}
            onBack={() => navigateTo('offers')}
            onGiftUpdated={setSelectedGift}
          />
        ) : (
          <ProductDetails
            key={`${productId}-${productReviewId}`}
            product={!productReviewId && selectedProduct && String(selectedProduct._id || selectedProduct.id) === String(productId) ? selectedProduct : undefined}
            productId={productId}
            initialReviewId={productReviewId}
            addToCart={addToCart}
            onBack={sharedProductIsValid ? closeSharedProduct : handleBack}
          />
        )}
      </MasterLayout>
    );
  }

  return (
    <>
      <MasterLayout activeTab={activeTab} setActiveTab={navigateTo} breadcrumbItems={breadcrumbItems} wishlistCount={wishlistItems.length} onOpenAuth={openAuthModal} categories={categories.length > 0 ? categories : nestedCategories} handleBack={handleBack} productFilters={productFilters} setProductFilters={setProductFilters} brands={availableBrands} maxProductPrice={maxProductPrice}>
        {activeTab === 'customer-dashboard' ? <CustomerDashboard wishlistItems={wishlistItems} toggleWishlist={toggleWishlist} navigateTo={navigateTo} /> : activeTab === 'profile' ? <CustomerProfile wishlistItems={wishlistItems} toggleWishlist={toggleWishlist} navigateTo={navigateTo} /> : activeTab === 'track-order' && user?.role === 'customer' ? <CustomerOrders /> : activeTab === 'offers' ? <GiftOffers onOpenGift={openGiftDetails} /> : <HomeLandingPage
          activeTab={activeTab}
          navigateTo={navigateTo}
          history={history}
          handleBack={handleBack}
          currentCategory={currentCategory}
          displayedProducts={displayedProducts}
          isLoading={isLoading}
          nestedCategories={categories.length > 0 ? categories : nestedCategories}
          addToCart={addToCart}
          decreaseQuantity={decreaseQuantity}
          removeFromCart={removeFromCart}
          cartItems={cartItems}
          setIsCartOpen={setIsCartOpen}
          setAppliedCoupon={setAppliedCoupon}
          wishlistItems={wishlistItems}
          toggleWishlist={toggleWishlist}
          onOpenDetails={openProductDetails}
          onOpenGift={openGiftDetails}
        />}
      </MasterLayout>

      {showAuthModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="relative my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              aria-label="Close authentication dialog"
              className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              ×
            </button>
            <h2 className="mb-6 pr-8 text-2xl font-bold text-slate-900">
              {authView === 'register' ? 'Create your account' : authView === 'forgot' ? 'Reset your password' : 'Welcome back'}
            </h2>
            {authView === 'register' ? (
              <Register onSuccess={() => setShowAuthModal(false)} onShowLogin={() => setAuthView('login')} />
            ) : authView === 'forgot' ? (
              <ForgotPassword onShowLogin={() => setAuthView('login')} />
            ) : (
              <Login
                onSuccess={() => setShowAuthModal(false)}
                onShowRegister={() => setAuthView('register')}
                onShowForgotPassword={() => setAuthView('forgot')}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};

function App() {
  return <AppContent />;
}

export default App;
