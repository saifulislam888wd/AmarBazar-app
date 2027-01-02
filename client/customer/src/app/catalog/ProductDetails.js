'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaShoppingCart } from 'react-icons/fa';
import { ArrowLeft, ShieldCheck, Layers, Play, Box, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { productAPI } from '../../services/apiService';
import { getProductDiscountPercentage } from '../../utils/productPricing';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode } from 'swiper/modules';
import EffectCubeSlider from '../../../../shared/ui/components/sliders/Effect-cubeSlider';
import Product3DView from '../../components/(storefront)/3d-views/3d-views';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/effect-cube';
import 'swiper/css/pagination';
import 'swiper/css/free-mode';

const productDetailsCache = new Map();

const ProductDetails = ({ product: propProduct, productId, initialReviewId = '', addToCart, onClose, onBack, onEdit, isAdmin = false }) => {
  const cachedProduct = productId ? productDetailsCache.get(productId) : null;
  const [product, setProduct] = useState(propProduct || cachedProduct || null);
  const [loading, setLoading] = useState(!propProduct && !cachedProduct);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [showAllImages, setShowAllImages] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState(initialReviewId ? 'Reviews' : 'Description');
  const [review, setReview] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyErrors, setReplyErrors] = useState({});
  const [savingReplyId, setSavingReplyId] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [show3DView, setShow3DView] = useState(false);
  const [is3DSectionExpanded, setIs3DSectionExpanded] = useState(false);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [packageQuantities, setPackageQuantities] = useState({});
  const [selectedPackageColor, setSelectedPackageColor] = useState('');
  const { cartItems = [], setIsCartOpen } = useCart();
  const unit = product?.attributes?.unit || 'piece';
  const weightBased = Boolean(product?.attributes?.weightBased);
  const quantityStep = weightBased
    ? Math.max(0.001, Number(product?.attributes?.quantityStep) || 0.001)
    : Math.max(1, Math.ceil(Number(product?.attributes?.quantityStep) || 1));
  const currentProductId = product?._id || product?.id || productId || '';
  const packageVariants = Array.isArray(product?.colorVariants) && product.colorVariants.length
    ? product.colorVariants
    : (Array.isArray(product?.attributes?.colorVariants) ? product.attributes.colorVariants : []);
  
  // Swiper ইনস্ট্যান্স ধরার জন্য রেফারেন্স
  const swiperRef = useRef(null);

  useEffect(() => {
    if (propProduct && !initialReviewId) {
      productDetailsCache.set(productId || propProduct._id, propProduct);
      setProduct(propProduct);
      setLoading(false);
      return;
    }
    if (!productId) return;
    const cached = initialReviewId ? null : productDetailsCache.get(productId);
    if (cached) {
      setProduct(cached);
      setLoading(false);
      return;
    }

    let isCurrent = true;
    productAPI.getById(productId)
      .then(({ data }) => {
        productDetailsCache.set(productId, data);
        if (isCurrent) setProduct(data);
      })
      .catch(() => { if (isCurrent) setProduct(null); })
      .finally(() => { if (isCurrent) setLoading(false); });

    return () => { isCurrent = false; };
  }, [propProduct, productId, initialReviewId]);

  useEffect(() => {
    if (!initialReviewId || !product || loading) return undefined;
    const focusTimer = window.setTimeout(() => {
      document.getElementById(`product-review-${initialReviewId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [initialReviewId, loading, product]);

  const availableColors = useMemo(() => {
    const colors = new Map();
    (product?.colorVariants || []).forEach((item) => {
      const name = String(item.color || '').trim();
      if (name) colors.set(name.toLowerCase(), {
        name,
        colorCode: item.colorCode || '#64748b',
      });
    });
    return [...colors.values()];
  }, [product]);

  const availableSizes = useMemo(() => {
    const sizes = new Set();
    (product?.colorVariants || []).forEach((item) => {
      const size = String(item.size || item.systemOption || '').trim();
      const color = String(item.color || '').trim();
      if (
        size
        && (!selectedColor || !color || color.toLowerCase() === selectedColor.toLowerCase())
      ) {
        sizes.add(size);
      }
    });
    return [...sizes];
  }, [product, selectedColor]);

  const matchingVariants = useMemo(() => (
    (product?.colorVariants || []).filter((item) => {
      const itemColor = String(item.color || '').trim();
      const itemSize = String(item.size || item.systemOption || '').trim();
      const colorMatches = !selectedColor || !itemColor || itemColor.toLowerCase() === selectedColor.toLowerCase();
      const sizeMatches = !selectedSize || !itemSize || itemSize === selectedSize;
      return colorMatches && sizeMatches;
    })
  ), [product, selectedColor, selectedSize]);

  const variant = useMemo(() => {
    const variants = product?.colorVariants || [];
    return variants.find((item) => {
      const itemColor = String(item.color || '').trim();
      const itemSize = String(item.size || item.systemOption || '').trim();
      return (!selectedColor || itemColor.toLowerCase() === selectedColor.toLowerCase())
        && (!selectedSize || itemSize === selectedSize);
    }) || null;
  }, [product, selectedColor, selectedSize]);

  const colorVariants = useMemo(() => (
    (product?.colorVariants || []).filter((item) =>
      !selectedColor
      || String(item.color || '').trim().toLowerCase() === selectedColor.toLowerCase()
    )
  ), [product, selectedColor]);

  const colorPriceRange = useMemo(() => {
    const prices = colorVariants
      .map((item) => Number(item.price))
      .filter((price) => Number.isFinite(price) && price >= 0);
    if (!prices.length) return null;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return minPrice === maxPrice ? minPrice : null;
  }, [colorVariants]);

  const colorPriceLabel = useMemo(() => {
    const prices = colorVariants
      .map((item) => Number(item.price))
      .filter((price) => Number.isFinite(price) && price >= 0);
    if (!prices.length) return '';
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    return minPrice === maxPrice
      ? `৳${minPrice.toLocaleString('en-BD')}`
      : `৳${minPrice.toLocaleString('en-BD')} - ৳${maxPrice.toLocaleString('en-BD')}`;
  }, [colorVariants]);

  const getVariantStock = (items) => {
    const totalRawStock = (items || []).reduce(
      (total, item) => total + (Number(item.stock) || 0),
      0
    );
    return weightBased ? totalRawStock / 1000 : totalRawStock;
  };

  const totalVariantStock = getVariantStock(product?.colorVariants || []);
  const colorVariantStock = getVariantStock(
    (product?.colorVariants || []).filter((item) =>
      String(item.color || '').trim().toLowerCase() === selectedColor.toLowerCase()
    )
  );
  const sizeVariantStock = getVariantStock(
    (product?.colorVariants || []).filter((item) =>
      String(item.size || item.systemOption || '').trim() === selectedSize
    )
  );
  const combinationVariantStock = getVariantStock(matchingVariants);

  useEffect(() => {
    setQuantity(quantityStep);
  }, [currentProductId, quantityStep]);

  useEffect(() => {
    setSelectedSize('');
  }, [selectedColor]);
  
  // লজিক: কালার সিলেক্ট করলে প্রথম স্লাইড হবে টগল বাটন, আর দ্বিতীয় স্লাইড হবে কালার ভ্যারিয়েন্টের প্রথম ছবি
  const images = useMemo(() => {
    const mainImages = product?.gallery?.length
      ? product.gallery.map((item) => typeof item === 'string' ? { url: item, type: 'image' } : item)
      : (product?.images || []).map((url) => ({ url, type: 'image' }));
    const variantImages = (variant?.images || []).map((url) => ({ url, type: 'image' }));
    const firstMainImage = mainImages.find((item) => item.type === 'image') || mainImages[0] || { url: 'https://swiperjs.com/demos/images/abstract-1.jpg', type: 'image' };
    
    if (!selectedColor || showAllImages) {
      const allVariantImages = product?.colorVariants?.flatMap((item) => (item.images || []).map((url) => ({ url, type: 'image' }))) || [];
      return [...new Map([...mainImages, ...allVariantImages].map((item) => [item.url, item])).values()];
    } else {
      return [firstMainImage, ...variantImages];
    }
  }, [product, variant, selectedColor, showAllImages]);
  
  // কালার পরিবর্তন হলে সরাসরি ১ নম্বর ইনডেক্সে (অর্থাৎ কালার ভ্যারিয়েন্টের প্রথম ছবি) চলে যাবে
  useEffect(() => {
    setShowAllImages(false);
    if (selectedColor) {
      setSelectedImage(1);
      if (swiperRef.current && swiperRef.current.swiper) {
        swiperRef.current.swiper.slideTo(1);
      }
    } else {
      setSelectedImage(0);
      if (swiperRef.current && swiperRef.current.swiper) {
        swiperRef.current.swiper.slideTo(0);
      }
    }
  }, [selectedColor]);

  const rawAvailableStock = matchingVariants.length
    ? matchingVariants.reduce((total, item) => total + (Number(item.stock) || 0), 0)
    : (Number(variant ? variant.stock : product?.stock) || 0);
  const availableStock = Math.max(0, weightBased ? rawAvailableStock / 1000 : Math.floor(rawAvailableStock));
  const quantityUnits = Number(quantity) / quantityStep;
  const hasValidQuantityStep = Math.abs(quantityUnits - Math.round(quantityUnits)) < 1e-8;
  const hasVariantPrice = variant?.price !== null && variant?.price !== undefined && variant?.price !== '';
  const selectedUnitPrice = selectedSize
    ? (hasVariantPrice ? Number(variant.price) : Number(product?.price || 0))
    : (colorPriceRange !== null
      ? colorPriceRange
      : (colorVariants.length
        ? Number(colorVariants[0]?.price || product?.price || 0)
        : Number(product?.price || 0)));
  const selectedVariantLabel = [selectedSize, selectedColor].filter(Boolean).join(' / ') || null;
  const discountPercentage = getProductDiscountPercentage(product);
  const discounted = discountPercentage > 0;
  const getVariantAvailableQuantity = (item) => {
    const stock = Number(item?.stock) || 0;
    return Math.max(0, weightBased ? stock / 1000 : Math.floor(stock));
  };
  const getVariantReservedQuantity = (variantId) => cartItems
    .filter((cartItem) => String(cartItem._id || cartItem.id) === String(currentProductId))
    .reduce((total, cartItem) => {
      if (cartItem.isPackage) {
        return total + (cartItem.packageItems || []).reduce((packageTotal, packageItem) => (
          String(packageItem.variantId || '') === String(variantId)
          && (packageItem.unit || 'piece') === unit
            ? packageTotal + Number(packageItem.qty || 0) * Number(cartItem.qty || 1)
            : packageTotal
        ), 0);
      }

      return String(cartItem.variantId || cartItem.variant_id || '') === String(variantId)
        && (cartItem.unit || 'piece') === unit
        ? total + Number(cartItem.qty || 0)
        : total;
    }, 0);
  const packageColors = [...packageVariants.reduce((colors, item) => {
    const name = String(item.color || '').trim();
    const key = name.toLowerCase();
    if (name && !colors.has(key)) {
      colors.set(key, { name, colorCode: item.colorCode || '#64748b', available: 0 });
    }
    if (name) {
      colors.get(key).available += Math.max(
        0,
        getVariantAvailableQuantity(item) - getVariantReservedQuantity(item.id || item._id || ''),
      );
    }
    return colors;
  }, new Map()).values()];
  const visiblePackageVariants = packageVariants.filter((item) => {
    const color = String(item.color || '').trim();
    return packageColors.length
      ? color.toLowerCase() === selectedPackageColor.toLowerCase()
      : !color;
  });
  const packageItems = packageVariants.map((item, index) => {
    const variantId = String(item.id || item._id || `variant-${index}`);
    return {
      variantId: String(item.id || item._id || ''),
      variantLabel: [item.color, item.size || item.systemOption].filter(Boolean).join(' / ') || `Variant ${index + 1}`,
      qty: Number(packageQuantities[variantId]) || 0,
      unit,
      price: Number(item.price ?? product?.price) || 0,
      available: Math.max(
        0,
        getVariantAvailableQuantity(item) - getVariantReservedQuantity(item.id || item._id || ''),
      ),
    };
  }).filter((item) => item.qty > 0);
  const packageTotal = packageItems.reduce((total, item) => total + item.price * item.qty, 0);
  const packageQuantity = packageItems.reduce((total, item) => total + item.qty, 0);
  const canAddPackage = packageItems.length > 0 && packageItems.every((item) => (
    item.qty <= item.available
    && Math.abs(item.qty / quantityStep - Math.round(item.qty / quantityStep)) <= 1e-8
  ));
  const packageAvailableStock = packageVariants.reduce(
    (total, item) => total + Math.max(
      0,
      getVariantAvailableQuantity(item) - getVariantReservedQuantity(item.id || item._id || ''),
    ),
    0,
  );
  const displayedStock = packageVariants.length ? packageAvailableStock : availableStock;

  useEffect(() => {
    if (!isPackageModalOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsPackageModalOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPackageModalOpen]);

  const handleDirectAddToCart = () => {
    addToCart?.({
      ...product,
      price: selectedUnitPrice,
      selectedColor: variant?.color,
      selectedVariantId: variant?.id || variant?._id,
      variantId: variant?.id || variant?._id,
      variantLabel: selectedVariantLabel,
      unit,
      images: images.filter((item) => item.type === 'image').map((item) => item.url),
    }, quantity);
  };

  const handleChoosePackage = () => {
    setPackageQuantities({});
    setSelectedPackageColor(String(packageVariants.find((item) => item.color)?.color || '').trim());
    setIsPackageModalOpen(true);
  };

  const addSelectedPackage = () => {
    if (!canAddPackage) return;
    addToCart?.(product, 1, {
      isPackage: true,
      packageItems,
      unit: 'package',
      price: packageTotal,
      basePrice: Number(product?.price) || 0,
    });
    setIsCartOpen?.(true);
    setIsPackageModalOpen(false);
    setPackageQuantities({});
  };

  const submitReview = async (event) => {
    event.preventDefault(); setReviewError('');
    try { 
      const { data } = await productAPI.addReview(product._id, { comment: review });
      productDetailsCache.set(productId || data._id, data);
      setProduct(data); 
      setReview(''); 
    } catch (error) { 
      setReviewError(error.response?.data?.message || 'Please sign in to add a review.'); 
    }
  };

  const submitAdminReply = async (event, item) => {
    event.preventDefault();
    const reply = (replyDrafts[item._id] ?? item.reply?.comment ?? '').trim();
    if (!reply || savingReplyId) return;

    setSavingReplyId(item._id);
    setReplyErrors((current) => ({ ...current, [item._id]: '' }));
    try {
      const { data } = await productAPI.replyToReview(product._id, item._id, reply);
      productDetailsCache.set(productId || data._id, data);
      setProduct(data);
    } catch (error) {
      setReplyErrors((current) => ({ ...current, [item._id]: error.response?.data?.message || 'Could not save the reply.' }));
    } finally {
      setSavingReplyId('');
    }
  };

  if (loading) return <div className="py-20 text-center font-semibold text-gray-600">Loading product details...</div>;
  if (!product) return <div className="py-20 text-center text-red-600">Product not found.</div>;

  return (
    <main className={`mx-auto max-w-5xl rounded-3xl border border-white/70 bg-white/45 px-4 py-8 shadow-[0_24px_70px_-28px_rgba(15,23,42,0.55)] backdrop-blur-2xl sm:px-7 ${onClose ? '' : 'mt-10'}`}>
      {/* Top Bar: Back & Edit Button */}
      <div className="mb-6 flex justify-between items-center">
        <button 
          type="button" 
          onClick={onClose || onBack} 
          className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-orange-600 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </button>
        {onEdit && (
          <button 
            type="button" 
            onClick={onEdit} 
            className="rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition shadow-sm"
          >
            Edit product
          </button>
        )}
      </div>

      <section className="grid gap-12 lg:grid-cols-2 mb-12">
        {/* Main Swiper & Thumbnail Swiper Section */}
        <div className={show3DView && is3DSectionExpanded ? 'lg:col-span-2' : ''}>
          {/* Main Cube Slider */}
          <div className={`relative w-full overflow-hidden rounded-2xl border border-white/70 bg-white/35 shadow-inner shadow-white/40 backdrop-blur-xl ${show3DView && is3DSectionExpanded ? 'aspect-square' : 'h-96'}`}>
            {show3DView ? (
              <Product3DView
                embedded
                coverImage={
                  (
                    images[selectedImage]?.type === 'image'
                      ? images[selectedImage].url
                      : images.find((item) => item.type === 'image')?.url
                  ) ||
                  product?.image_url ||
                  product?.images?.[0] ||
                  ''
                }
                images={images
                  .filter((item) => item.type === 'image' && item.url)
                  .map((item) => item.url)}
                isExpanded={is3DSectionExpanded}
                onExpand={() => setIs3DSectionExpanded((current) => !current)}
                onClose={() => {
                  setShow3DView(false);
                  setIs3DSectionExpanded(false);
                }}
              />
            ) : (
              <EffectCubeSlider
                slides={images}
                selectedIndex={selectedImage}
                swiperRef={swiperRef}
                onSlideChange={setSelectedImage}
                altText={product.name}
                fallbackImage="https://swiperjs.com/demos/images/abstract-1.jpg"
                imageClassName={`h-full w-full object-cover ${
                  selectedColor && !showAllImages ? 'brightness-50 filter' : ''
                }`}
                renderOverlay={({ index }) => (
                  selectedColor && !showAllImages && index === 0 ? (
                    <div
                      onClick={() => {
                        setShowAllImages(true);
                        setSelectedImage(0);
                        swiperRef.current?.swiper?.slideTo(0);
                      }}
                      className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center p-4 text-center text-white transition bg-black/40 hover:bg-black/50"
                    >
                      <Layers className="mb-2 h-10 w-10 animate-bounce text-orange-400" />
                      <span className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-bold shadow-lg">
                        Show All Main Photos ({product?.images?.length || 0})
                      </span>
                    </div>
                  ) : null
                )}
              />
            )}
            <button
              type="button"
              onClick={() => {
                setShow3DView((current) => !current);
                setIs3DSectionExpanded(false);
              }}
              className="absolute right-3 top-3 z-[70] flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-500 px-3 py-1.5 text-xs font-black tracking-wide text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-600"
              aria-label={show3DView ? 'Close 3D view' : 'Open 3D view'}
            >
              {show3DView ? <X size={14} /> : <Box size={15} />}
              {show3DView ? 'Close' : '3D'}
            </button>
          </div>

          {/* Thumbnail Swiper Slider */}
          {images.length > 1 && !(show3DView && is3DSectionExpanded) && (
            <div className="mt-3 w-full">
              <SwistThumbnails 
                images={images} 
                selectedImage={selectedImage} 
                onSelect={(index) => {
                  if (selectedColor && !showAllImages && index === 0) {
                    setShowAllImages(true);
                    setSelectedImage(0);
                    if (swiperRef.current && swiperRef.current.swiper) {
                      swiperRef.current.swiper.slideTo(0);
                    }
                  } else {
                    setSelectedImage(index);
                    if (swiperRef.current && swiperRef.current.swiper) {
                      swiperRef.current.swiper.slideTo(index);
                    }
                  }
                }} 
                selectedColor={selectedColor}
                showAllImages={showAllImages}
              />
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="mt-3 text-xl font-extrabold text-gray-900">{product.name}</h1>
            <p className="">
              Band: <span className="text-xs font-bold text-orange-700 uppercase bg-orange-500/10 px-3 py-1 rounded-full tracking-wider">{product.brand || 'AmarBazar'}</span>
            </p>
            
            <p className="mt-3 text-sm text-slate-500">{product.reviewsCount || 0} customer reviews</p>

            <div className="mt-4 flex items-end gap-3">
              <p className="text-3xl font-black text-gray-900">৳{selectedUnitPrice.toLocaleString('en-BD', { maximumFractionDigits: 2 })}{weightBased ? ' / kg' : ''}</p>
              {discounted && !hasVariantPrice && (
                <>
                  <p className="text-lg text-slate-400 line-through">৳{Math.round(Number(product.compareAtPrice)).toLocaleString()}</p>
                  <span className="mb-1 rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-700">{discountPercentage}% OFF</span>
                </>
              )}
            </div>

            {product.sku && <p className="mt-2 text-sm text-slate-500">SKU: {product.sku}</p>}
            

            {product.highlights?.length > 0 && (
              <ul className="mt-4 list-inside list-disc space-y-1 text-sm text-slate-700">
                {product.highlights.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            )}

            {availableSizes.length > 0 && (
              <div className="mt-5">
                <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Stock</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">{totalVariantStock} {unit}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Selected Colour</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">
                      {selectedColor ? `${colorVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Selected Size</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">
                      {selectedSize ? `${sizeVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">This Option</p>
                    <p className={`mt-0.5 text-sm font-extrabold ${combinationVariantStock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {selectedColor || selectedSize ? `${combinationVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                </div>

                <p className="font-semibold text-sm">Size: <span className="font-normal">{selectedSize || 'Select size'}</span></p>
                <div className="mt-2 flex w-full gap-2 overflow-x-auto border-b border-slate-200 pb-2">
                  {availableSizes.map((size) => {
                    const sizeStockVariants = (product?.colorVariants || []).filter((item) => {
                      const itemSize = String(item.size || item.systemOption || '').trim();
                      const itemColor = String(item.color || '').trim();
                      return itemSize === size
                        && (!selectedColor || !itemColor || itemColor.toLowerCase() === selectedColor.toLowerCase());
                    });
                    const sizeStock = sizeStockVariants.reduce(
                      (total, item) => total + (weightBased
                        ? Number(item.stock || 0) / 1000
                        : Number(item.stock || 0)),
                      0
                    );
                    const sizePrices = sizeStockVariants
                      .map((item) => Number(item.price))
                      .filter((price) => Number.isFinite(price) && price >= 0);
                    const sizePrice = sizePrices.length ? Math.min(...sizePrices) : null;

                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-16 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                          selectedSize === size
                            ? 'border-orange-600 bg-orange-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-orange-400'
                        }`}
                      >
                        <span className="block">{size}</span>
                        <span className={`mt-0.5 block text-[10px] ${selectedSize === size ? 'text-orange-100' : 'text-slate-500'}`}>
                          {sizeStock} in stock
                        </span>
                        {sizePrice !== null && (
                          <span className={`mt-0.5 block text-[10px] ${selectedSize === size ? 'text-orange-100' : 'text-orange-700'}`}>
                            ৳{sizePrice.toLocaleString('en-BD')}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {availableColors.length > 0 && (
              <div className="mt-4">
                <p className="font-semibold text-sm">
                  Colour: <span className="font-normal">{selectedColor || 'Select colour'}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {availableColors.map((color) => {
                    const colorStock = (product?.colorVariants || []).reduce((total, item) => {
                      const itemColor = String(item.color || '').trim();
                      const itemSize = String(item.size || item.systemOption || '').trim();
                      if (itemColor.toLowerCase() !== color.name.toLowerCase()) return total;
                      if (selectedSize && itemSize !== selectedSize) return total;
                      return total + (weightBased
                        ? Number(item.stock || 0) / 1000
                        : Number(item.stock || 0));
                    }, 0);

                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        title={`${color.name}: ${colorStock} in stock`}
                        aria-label={`${color.name}: ${colorStock} in stock`}
                        className={`relative h-10 w-10 rounded-full border-2 shadow-sm transition ${
                          selectedColor.toLowerCase() === color.name.toLowerCase()
                            ? 'border-slate-900 ring-2 ring-orange-500 ring-offset-2'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: color.colorCode }}
                      >
                        <span className="absolute inset-0 flex items-center justify-center rounded-full text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                          {colorStock}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-gray-100 pt-6">
            <div className="flex items-center gap-2 text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4 text-green-600" /> 
              <span className={displayedStock ? 'text-emerald-600' : 'text-red-600'}>
                {displayedStock ? `100% Authentic Product | ${displayedStock.toLocaleString('en-BD', { maximumFractionDigits: 3 })} ${unit} in stock` : 'Out of stock'}
              </span>
            </div>

            {!isAdmin && (
              <div className="flex flex-wrap gap-3">

                <button
                  disabled={!availableStock || quantity <= 0 || !hasValidQuantityStep || (product.colorVariants?.length > 0 && !variant)}
                  type="button"
                  onClick={handleDirectAddToCart}
                  className="flex bg-orange-600 hover:bg-orange-700 text-white font-bold px-5 py-3 rounded-xl flex items-center justify-center gap-3 transition shadow-lg shadow-orange-600/20 disabled:opacity-50"
                >
                  <FaShoppingCart/>
                </button>
                {packageVariants.length > 0 && (
                  <button
                    disabled={packageAvailableStock <= 0}
                    type="button"
                    onClick={handleChoosePackage}
                    className="flex rounded-xl border-2 border-orange-600 bg-white px-5 py-3 font-bold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
                  >
                    Choose Package
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {isPackageModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setIsPackageModalOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-details-package-title"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 sm:p-6">
              <div>
                <h2 id="product-details-package-title" className="text-lg font-bold text-slate-900">Choose package contents</h2>
                <p className="mt-1 text-sm text-slate-600">{product.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close package selection"
                onClick={() => setIsPackageModalOpen(false)}
                className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {packageColors.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Color: <span className="font-normal">{selectedPackageColor || 'Select color'}</span>
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Choose package color">
                    {packageColors.map((color) => {
                      const isActive = color.name.toLowerCase() === selectedPackageColor.toLowerCase();
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => setSelectedPackageColor(color.name)}
                          aria-pressed={isActive}
                          title={`${color.name}: ${color.available} ${unit} available`}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            isActive
                              ? 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-200'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300'
                          }`}
                        >
                          <span className="h-5 w-5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: color.colorCode }} />
                          <span>{color.name}</span>
                          <span className="text-[10px] text-slate-500">{color.available}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="hidden grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-4 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500 sm:grid">
                  <span>Variant</span><span>Price</span><span>Available</span><span>Quantity</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {visiblePackageVariants.map((item, index) => {
                    const variantId = String(item.id || item._id || `variant-${index}`);
                    const available = Math.max(
                      0,
                      getVariantAvailableQuantity(item) - getVariantReservedQuantity(item.id || item._id || ''),
                    );
                    const label = [item.color, item.size || item.systemOption].filter(Boolean).join(' / ') || `Variant ${index + 1}`;
                    const price = Number(item.price ?? product.price) || 0;
                    return (
                      <div key={variantId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:gap-4 sm:px-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{label}</p>
                          <p className="mt-0.5 text-xs text-slate-500 sm:hidden">
                            ৳{price.toLocaleString('en-BD')} · {available} {unit} available
                          </p>
                        </div>
                        <span className="hidden text-sm font-medium text-slate-700 sm:block">৳{price.toLocaleString('en-BD')}</span>
                        <span className="hidden text-xs text-slate-500 sm:block">{available} {unit}</span>
                        <input
                          type="number"
                          min="0"
                          max={available}
                          step={quantityStep}
                          value={packageQuantities[variantId] ?? ''}
                          disabled={available < quantityStep}
                          onChange={(event) => setPackageQuantities((current) => ({
                            ...current,
                            [variantId]: event.target.value,
                          }))}
                          aria-label={`${label} package quantity`}
                          className="w-24 rounded-lg border border-slate-300 p-2 text-sm disabled:bg-slate-100"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              {packageItems.length > 0 && (
                <div className="rounded-xl bg-orange-50 p-3">
                  <p className="text-xs font-bold text-orange-900">Selected package</p>
                  <ul className="mt-2 space-y-1">
                    {packageItems.map((item) => (
                      <li key={item.variantId} className="flex justify-between gap-3 text-xs text-slate-700">
                        <span>{item.variantLabel} × {item.qty} {unit}</span>
                        <span className="shrink-0 font-semibold">৳{(item.price * item.qty).toLocaleString('en-BD')}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 flex justify-between border-t border-orange-200 pt-2 text-sm font-bold text-orange-900">
                    <span>Package total ({packageQuantity} {unit})</span>
                    <span>৳{packageTotal.toLocaleString('en-BD')}</span>
                  </p>
                </div>
              )}
            </div>
            <footer className="flex gap-3 border-t border-slate-200 p-4 sm:p-6">
              <button
                type="button"
                onClick={() => setIsPackageModalOpen(false)}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addSelectedPackage}
                disabled={!canAddPackage}
                className="flex-1 rounded-xl bg-orange-500 px-4 py-3 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Add Package · ৳{packageTotal.toLocaleString('en-BD')}
              </button>
            </footer>
          </section>
        </div>,
        document.body
      )}

      {/* Tabs & Content Section */}
      <section className="container mx-auto border-t border-white/50 py-6">
        <ul className="flex flex-wrap border-b border-gray-200 mb-6 text-base">
          {['Description', 'Specifications', 'Reviews'].map((item) => (
            <li key={item}>
              <button
                type="button"
                onClick={() => setTab(item)}
                className={`px-4 py-2 -mb-px border-b-2 font-medium transition-colors ${
                  tab === item
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-orange-600 hover:border-orange-600'
                }`}
              >
                {item}
              </button>
            </li>
          ))}
        </ul>

        <div className="min-h-[150px] w-full rounded-2xl border border-white/60 bg-white/20 p-5 shadow-inner shadow-white/30 backdrop-blur-xl">
          {tab === 'Description' && (
            <div>
              <h3 className="font-bold mb-2 text-lg">Description</h3>
              <p className="whitespace-pre-line leading-relaxed text-gray-700">{product.description || 'No description added.'}</p>
            </div>
          )}

          {tab === 'Specifications' && (
            <div>
              <h3 className="font-bold mb-2 text-lg">Specifications</h3>
              {product.specifications?.length ? (
                <dl className="grid gap-px overflow-hidden rounded-xl border border-white/50 bg-white/20 sm:grid-cols-2">
                  {product.specifications.map((item, index) => (
                    <div key={index} className="bg-white/35 p-3 backdrop-blur-md">
                      <dt className="text-xs text-slate-500">{item.label}</dt>
                      <dd className="font-semibold text-slate-800">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-slate-500 text-sm">No specifications added.</p>
              )}
            </div>
          )}

          {tab === 'Reviews' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-bold text-lg">Customer Reviews</h3>
                {product.reviews?.length === 0 || !product.reviews ? (
                  <p className="text-gray-500 text-sm">No reviews yet. Be the first to write one!</p>
                ) : (
                  product.reviews.map((item) => (
                    <article key={item._id} id={`product-review-${item._id}`} className="border-b border-gray-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-orange-600">{item.name}</span>
                      </div>
                      <p className="mt-1 text-gray-700 text-sm">{item.comment}</p>
                      {item.reply && <div className="mt-3 rounded-xl border-l-4 border-orange-400 bg-orange-50 p-3"><p className="text-xs font-bold text-orange-700">Admin reply{item.reply.name ? ` · ${item.reply.name}` : ''}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{item.reply.comment}</p></div>}
                      {isAdmin && <form onSubmit={(event) => submitAdminReply(event, item)} className="mt-3 rounded-xl bg-slate-50 p-3"><label htmlFor={`review-reply-${item._id}`} className="text-xs font-semibold text-slate-600">{item.reply ? 'Update your reply' : 'Reply to this review'}</label>{replyErrors[item._id] && <p role="alert" className="mt-2 text-xs text-red-600">{replyErrors[item._id]}</p>}<textarea id={`review-reply-${item._id}`} required maxLength={2000} rows={2} value={replyDrafts[item._id] ?? item.reply?.comment ?? ''} onChange={(event) => setReplyDrafts((current) => ({ ...current, [item._id]: event.target.value }))} className="mt-2 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-orange-400" placeholder="Write a reply to the customer..." /><button type="submit" disabled={savingReplyId === item._id} className="mt-2 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60">{savingReplyId === item._id ? 'Saving…' : item.reply ? 'Update reply' : 'Send reply'}</button></form>}
                    </article>
                  ))
                )}
              </div>

              {!isAdmin && <form onSubmit={submitReview} className="mt-6 rounded-2xl border border-white/60 bg-white/25 p-4 shadow-inner shadow-white/30 backdrop-blur-xl">
                <h3 className="font-bold mb-2">Write a review</h3>
                {reviewError && <p className="mt-2 text-sm text-red-600">{reviewError}</p>}
                
                <textarea 
                  required 
                  value={review} 
                  onChange={(e) => setReview(e.target.value)} 
                  className="mt-3 w-full rounded-lg border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white" 
                  rows="3" 
                  placeholder="Share your experience about this product..." 
                />
                
                <button 
                  type="submit"
                  className="mt-3 rounded-lg bg-orange-600 hover:bg-orange-700 px-4 py-2 text-sm font-semibold text-white transition shadow-sm"
                >
                  Submit review
                </button>
              </form>}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

// হরিজন্টাল স্ক্রোলেবল থাম্বনেইল সোয়াইপার কম্পোনেন্ট
const SwistThumbnails = ({ images, selectedImage, onSelect, selectedColor, showAllImages }) => {
  return (
    <Swiper
      modules={[FreeMode]}
      freeMode={true}
      slidesPerView={'auto'}
      spaceBetween={10}
      className="w-full py-1"
    >
      {images.map((media, index) => (
        <SwiperSlide key={`${media.url}-${index}`} style={{ width: '64px' }}>
          <button 
            type="button" 
            onClick={() => onSelect(index)} 
            className={`h-16 w-16 overflow-hidden rounded-lg border-2 transition relative ${selectedImage === index ? 'border-orange-500 scale-105' : 'border-gray-200 opacity-70'}`}
          >
            {media.type === 'video' ? <><video src={media.url} muted preload="metadata" className="h-full w-full bg-black object-cover" /><span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"><Play size={20} fill="currentColor" /></span></> : <img src={media.url} alt="" className={`h-full w-full object-cover ${selectedColor && !showAllImages && index === 0 ? 'brightness-50' : ''}`} />}
            {selectedColor && !showAllImages && index === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold bg-black/50 text-center px-0.5">
                All
              </div>
            )}
          </button>
        </SwiperSlide>
      ))}
    </Swiper>
  );
};

export default ProductDetails;
