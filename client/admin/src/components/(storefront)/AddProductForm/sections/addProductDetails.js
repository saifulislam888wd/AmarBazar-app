'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { FaShoppingCart } from 'react-icons/fa';
import { ArrowLeft, ShieldCheck, Layers, Play, Pencil, Check, RotateCcw } from 'lucide-react';
import { brandAPI, productAPI } from '../../../../services/apiService';
import { getProductDiscountPercentage } from '../../../../utils/productPricing';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode } from 'swiper/modules';
import EffectCubeSlider from '../../../../../..//shared/ui/components/sliders/Effect-cubeSlider';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/effect-cube';
import 'swiper/css/pagination';
import 'swiper/css/free-mode';

const productDetailsCache = new Map();

const EditableText = ({
  storageKey,
  defaultText,
  isAdmin = false,
  as: Element = 'span',
  className = '',
  inputType = 'text',
  onSave,
  onRevert,
  prefix = '',
}) => {
  const [value, setValue] = useState(defaultText);
  const [draft, setDraft] = useState(defaultText);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    const saved = window.localStorage.getItem(storageKey);
    if (saved !== null) {
      setValue(saved);
      setDraft(saved);
    } else {
      setValue(defaultText);
      setDraft(defaultText);
    }
  }, [storageKey, defaultText]);

  const save = async () => {
    const nextValue = inputType === 'number'
      ? String(Math.max(0, Number(draft) || 0))
      : (draft.trim() || String(defaultText));
    setValue(nextValue);
    setEditing(false);
    if (storageKey) window.localStorage.setItem(storageKey, nextValue);
    if (onSave) await onSave(nextValue);
  };

  const revert = async () => {
    setValue(defaultText);
    setDraft(defaultText);
    setEditing(false);
    if (storageKey) window.localStorage.removeItem(storageKey);
    if (onRevert) await onRevert();
    else if (onSave) await onSave(defaultText);
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (!isAdmin) return <Element className={className}>{value}</Element>;

  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 ${className}`}>
      {editing ? (
        <>
          <input
            autoFocus
            type={inputType}
            min={inputType === 'number' ? '0' : undefined}
            step={inputType === 'number' ? '0.01' : undefined}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save();
              if (event.key === 'Escape') cancel();
            }}
            className="min-w-32 max-w-full rounded-md border border-orange-300 bg-white px-2 py-1 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-orange-200"
          />
          <button type="button" onClick={save} title="Save label" aria-label="Save label" className="rounded-md p-1 text-emerald-600 hover:bg-emerald-50">
            <Check size={14} />
          </button>
          <button type="button" onClick={cancel} title="Cancel rename" aria-label="Cancel rename" className="text-lg leading-none text-slate-400 hover:text-slate-700">
            ×
          </button>
        </>
      ) : (
        <>
          <Element>{value}</Element>
          <button type="button" onClick={() => setEditing(true)} title="Rename this text" aria-label={`Rename ${value}`} className="rounded-md p-1 text-slate-400 opacity-60 transition hover:bg-orange-50 hover:text-orange-600 group-hover:opacity-100">
            <Pencil size={12} />
          </button>
          {value !== defaultText && (
            <button type="button" onClick={revert} title="Restore original text" aria-label={`Restore ${defaultText}`} className="rounded-md p-1 text-slate-400 opacity-60 transition hover:bg-slate-100 hover:text-slate-700">
              <RotateCcw size={12} />
            </button>
          )}
        </>
      )}
    </span>
  );
};

const ProductDetails = ({ product: propProduct, productId, initialReviewId = '', addToCart, onClose, onBack, onEdit, isAdmin = false, compact = false }) => {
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
  const unit = product?.attributes?.unit || 'piece';
  const weightBased = Boolean(product?.attributes?.weightBased);
  const quantityStep = weightBased
    ? Math.max(0.001, Number(product?.attributes?.quantityStep) || 0.001)
    : Math.max(1, Math.ceil(Number(product?.attributes?.quantityStep) || 1));
  const currentProductId = product?._id || product?.id || productId || '';
  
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

  const labelKey = (key) => `product-details-label:${currentProductId}:${key}`;

  const updateProductField = async (payload) => {
    if (!currentProductId) return;
    try {
      const { data } = await productAPI.update(currentProductId, payload);
      const nextProduct = data?.data || data;
      setProduct((current) => {
        const merged = { ...current, ...nextProduct };
        return merged;
      });
      productDetailsCache.set(productId || currentProductId, nextProduct);
    } catch (error) {
      window.alert(error.response?.data?.message || 'Could not update product.');
    }
  };

  const saveProductName = (name) => updateProductField({ name });

  const saveBrandName = async (name) => {
    const brandId = product.brand_id || product.brand?.id || product.brand?._id;
    if (brandId) {
      try {
        await brandAPI.update(brandId, { name });
        setProduct((current) => ({
          ...current,
          brand: name,
          brand_id: brandId,
        }));
      } catch (error) {
        window.alert(error.response?.data?.message || 'Could not update brand.');
      }
      return;
    }
    await updateProductField({
      attributes: { ...product.attributes, brandName: name },
    });
  };

  const saveProductPrice = (price) => {
    const numericPrice = Number(price);
    if (variant) {
      return updateProductField({
        price: numericPrice,
        attributes: {
          ...product.attributes,
          colorVariants: (product.colorVariants || []).map((item) =>
            String(item.id || item._id) === String(variant.id || variant._id)
              ? { ...item, price: numericPrice }
              : item
          ),
        },
      });
    }
    return updateProductField({ price: numericPrice });
  };

  return (
    <main className={`mx-auto ${compact ? 'max-w-full' : 'max-w-5xl'} rounded-3xl border border-white/70 bg-white/45 ${compact ? 'px-2 py-3' : 'px-4 py-8 sm:px-7'} shadow-[0_24px_70px_-28px_rgba(15,23,42,0.55)] backdrop-blur-2xl ${onClose ? '' : 'mt-10'}`}>
      {/* Top Bar: Back & Edit Button */}
      {!compact && <div className="mb-6 flex justify-between items-center">
        <button 
          type="button" 
          onClick={onClose || onBack} 
          className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-orange-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <EditableText
            storageKey={labelKey('back')}
            defaultText="Back to Products"
            isAdmin={isAdmin}
          />
        </button>
        {onEdit && (
          <button 
            type="button" 
            onClick={onEdit} 
            className="rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition shadow-sm"
          >
            <EditableText
              storageKey={labelKey('edit-product')}
              defaultText="Edit product"
              isAdmin={isAdmin}
            />
          </button>
        )}
      </div>}

      <section className={`grid mb-12 ${compact ? 'gap-4 lg:grid-cols-2' : 'gap-12 lg:grid-cols-2'}`}>
        {/* Main Swiper & Thumbnail Swiper Section */}
        <div>
          {/* Main Cube Slider */}
          <div className={`relative w-full overflow-hidden rounded-2xl border border-white/70 bg-white/35 shadow-inner shadow-white/40 backdrop-blur-xl ${compact ? 'h-64' : 'h-96'}`}>
            {images.length > 0 ? (
              <EffectCubeSlider
                slides={images}
                selectedIndex={selectedImage}
                swiperRef={swiperRef}
                onSlideChange={setSelectedImage}
                altText={product.name}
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
                        <EditableText storageKey={labelKey('show-all-main-photos')} defaultText="Show All Main Photos" isAdmin={isAdmin} />
                        {' '}({product?.images?.length || 0})
                      </span>
                    </div>
                  ) : null
                )}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center border border-dashed border-slate-200 text-xs font-medium text-slate-400">
                {compact ? 'Image preview' : ''}
              </div>
            )}
          </div>

          {/* Thumbnail Swiper Slider */}
          {images.length > 1 && (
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
            {product.name && (
              <h1 className="mt-3 text-xl font-extrabold text-gray-900">
                {isAdmin ? (
                  <EditableText
                    storageKey={labelKey('product-name')}
                    defaultText={product.name}
                    isAdmin={isAdmin}
                    onSave={saveProductName}
                  />
                ) : product.name}
              </h1>
            )}
            {product.brand && <p className="mt-2">
              <EditableText
                storageKey={labelKey('brand-label')}
                defaultText="Brand:"
                isAdmin={isAdmin}
              />{' '}
              {isAdmin ? (
                <EditableText
                  storageKey={labelKey('brand-name')}
                  defaultText={product.brand || 'AmarBazar'}
                  isAdmin
                  onSave={saveBrandName}
                />
              ) : (
                <span className="text-xs font-bold text-orange-700 uppercase bg-orange-500/10 px-3 py-1 rounded-full tracking-wider">
                  {product.brand || 'AmarBazar'}
                </span>
              )}
            </p>}
            {(!compact || product.vendor) && (
              <p className="mt-2">
                <EditableText
                  storageKey={labelKey('company-label')}
                  defaultText="Company:"
                  isAdmin={isAdmin}
                />{' '}
                <span className="text-xs font-bold text-slate-700 uppercase bg-slate-100 px-3 py-1 rounded-full tracking-wider">
                  {product.vendor?.shopName ||
                    product.vendor?.shop_name ||
                    product.vendor?.name ||
                    product.vendor_name ||
                    product.sellerName ||
                    product.seller_name ||
                    product.company ||
                    'AmarBazar'}
                </span>
              </p>
            )}
            
            {!compact && (
              <p className="mt-3 text-sm text-slate-500">
                {product.reviewsCount || 0}{' '}
                <EditableText
                  storageKey={labelKey('customer-reviews')}
                  defaultText="customer reviews"
                  isAdmin={isAdmin}
                />
              </p>
            )}

            {selectedUnitPrice > 0 && <div className="mt-4 flex items-end gap-3">
              <p className="text-3xl font-black text-gray-900">
                ৳
                {isAdmin ? (
                  <EditableText
                    storageKey={labelKey('product-price')}
                    defaultText={String(Number(selectedUnitPrice).toFixed(2))}
                    isAdmin
                    inputType="number"
                    onSave={saveProductPrice}
                  />
                ) : (
                  selectedUnitPrice.toLocaleString('en-BD', { maximumFractionDigits: 2 })
                )}
                {weightBased ? ' / kg' : ''}
              </p>
              {discounted && !hasVariantPrice && (
                <>
                  <p className="text-lg text-slate-400 line-through">৳{Math.round(Number(product.compareAtPrice)).toLocaleString()}</p>
                  <span className="mb-1 rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-700">{discountPercentage}% OFF</span>
                </>
              )}
            </div>}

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
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      <EditableText storageKey={labelKey('total-stock')} defaultText="Total Stock" isAdmin={isAdmin} />
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">{totalVariantStock} {unit}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      <EditableText storageKey={labelKey('selected-colour')} defaultText="Selected Colour" isAdmin={isAdmin} />
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">
                      {selectedColor ? `${colorVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      <EditableText storageKey={labelKey('selected-size')} defaultText="Selected Size" isAdmin={isAdmin} />
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-800">
                      {selectedSize ? `${sizeVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      <EditableText storageKey={labelKey('this-option')} defaultText="This Option" isAdmin={isAdmin} />
                    </p>
                    <p className={`mt-0.5 text-sm font-extrabold ${combinationVariantStock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {selectedColor || selectedSize ? `${combinationVariantStock} ${unit}` : 'Select'}
                    </p>
                  </div>
                </div>

                <p className="font-semibold text-sm">
                  <EditableText storageKey={labelKey('size-label')} defaultText="Size:" isAdmin={isAdmin} />
                  {' '}
                  <span className="font-normal">{selectedSize || 'Select size'}</span>
                </p>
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
                  <EditableText storageKey={labelKey('colour-label')} defaultText="Colour:" isAdmin={isAdmin} />
                  {' '}
                  <span className="font-normal">{selectedColor || 'Select colour'}</span>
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
              <span className={availableStock ? 'text-emerald-600' : 'text-red-600'}>
                {availableStock ? (
                  <>
                    <EditableText storageKey={labelKey('authentic-product')} defaultText="100% Authentic Product" isAdmin={isAdmin} />
                    {' | '}
                    {availableStock.toLocaleString('en-BD', { maximumFractionDigits: 3 })} {unit}{' '}
                    <EditableText storageKey={labelKey('in-stock')} defaultText="in stock" isAdmin={isAdmin} />
                  </>
                ) : (
                  <EditableText storageKey={labelKey('out-of-stock')} defaultText="Out of stock" isAdmin={isAdmin} />
                )}
              </span>
            </div>

            {!isAdmin && !compact && (
              <div className="flex gap-3">
                <input 
                  type="number" 
                  min={quantityStep} 
                  max={availableStock || 1} 
                  step={quantityStep}
                  value={quantity} 
                  onChange={(e) => setQuantity(Math.min(availableStock || quantityStep, Math.max(0, Number(e.target.value))))} 
                  className="w-20 rounded-xl border border-gray-200 p-2 text-center font-semibold" 
                />
                <button 
                  disabled={!availableStock || quantity <= 0 || !hasValidQuantityStep || (product.colorVariants?.length > 0 && !variant)} 
                  type="button" 
                  onClick={() => addToCart?.({ ...product, price: selectedUnitPrice, selectedColor: variant?.color, selectedVariantId: variant?.id || variant?._id, variantId: variant?.id || variant?._id, variantLabel: selectedVariantLabel, unit, images: images.filter((item) => item.type === 'image').map((item) => item.url) }, quantity)} 
                  className="w-full md:w-auto bg-orange-600 hover:bg-orange-700 text-white font-bold px-8 py-3 rounded-xl flex items-center justify-center gap-3 transition shadow-lg shadow-orange-600/20 disabled:opacity-50"
                >
                  <FaShoppingCart />
                  {' '}
                  <EditableText storageKey={labelKey('add-to-cart')} defaultText={`Add ${unit} to Shopping Cart`} isAdmin={isAdmin} />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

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
                <EditableText
                  storageKey={labelKey(`tab-${item.toLowerCase()}`)}
                  defaultText={item}
                  isAdmin={isAdmin}
                />
              </button>
            </li>
          ))}
        </ul>

        <div className="min-h-[150px] w-full rounded-2xl border border-white/60 bg-white/20 p-5 shadow-inner shadow-white/30 backdrop-blur-xl">
          {tab === 'Description' && (
            <div>
              <h3 className="font-bold mb-2 text-lg">
                <EditableText storageKey={labelKey('description-heading')} defaultText="Description" isAdmin={isAdmin} />
              </h3>
              {product.description ? (
                <p className="whitespace-pre-line leading-relaxed text-gray-700">{product.description}</p>
              ) : !compact ? (
                <p className="whitespace-pre-line leading-relaxed text-gray-500">
                  <EditableText storageKey={labelKey('no-description')} defaultText="No description added." isAdmin={isAdmin} />
                </p>
              ) : null}
            </div>
          )}

          {tab === 'Specifications' && (
            <div>
              <h3 className="font-bold mb-2 text-lg">
                <EditableText storageKey={labelKey('specifications-heading')} defaultText="Specifications" isAdmin={isAdmin} />
              </h3>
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
                <p className="text-slate-500 text-sm">
                  <EditableText storageKey={labelKey('no-specifications')} defaultText="No specifications added." isAdmin={isAdmin} />
                </p>
              )}
            </div>
          )}

          {tab === 'Reviews' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-bold text-lg">
                  <EditableText storageKey={labelKey('customer-reviews-heading')} defaultText="Customer Reviews" isAdmin={isAdmin} />
                </h3>
                {product.reviews?.length === 0 || !product.reviews ? (
                  <p className="text-gray-500 text-sm">
                    <EditableText storageKey={labelKey('no-reviews')} defaultText="No reviews yet. Be the first to write one!" isAdmin={isAdmin} />
                  </p>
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
                <h3 className="font-bold mb-2">
                  <EditableText storageKey={labelKey('write-review')} defaultText="Write a review" isAdmin={isAdmin} />
                </h3>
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
                  <EditableText storageKey={labelKey('submit-review')} defaultText="Submit review" isAdmin={isAdmin} />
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
