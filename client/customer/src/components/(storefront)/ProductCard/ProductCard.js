// src/app/Customer/Customer/ProductCard.js

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import '../../../../../shared/ui/styles/index.css';
import {
  FaCopy,
  FaFacebookF,
  FaHeart,
  FaInstagram,
  FaMinus,
  FaPlus,
  FaPause,
  FaPlay,
  FaRegHeart,
  FaShoppingCart,
  FaShareAlt,
  FaShieldAlt,
  FaStar,
  FaStore,
  FaTwitter,
  FaWhatsapp,
} from 'react-icons/fa';
import { isValidProductId } from '../../../utils/productId';
import { getProductDiscountPercentage } from '../../../utils/productPricing';
import { couponAPI } from '../../../services/apiService';

const PRODUCT_CARD_BACKGROUND = new URL('../../../../../shared/assets/Logos/1150669773579293614.jpg', import.meta.url).href;

const getCardImageUrl = (media) => {
  if (media?.thumbnailUrl) return media.thumbnailUrl;
  if (!media?.url) return '';

  try {
    const imageUrl = new URL(media.url, window.location.href);
    const match = imageUrl.pathname.match(/^(.*\/storage\/catalog\/)([^/]+)\.(?:png|jpe?g)$/i);
    if (!match) return media.url;
    imageUrl.pathname = `${match[1]}thumbnails/${match[2]}.webp`;
    return imageUrl.toString();
  } catch {
    return media.url;
  }
};

const getVariantStock = (variant, weightBased = false) => {
  const stock = Number(variant?.stock);
  return Number.isFinite(stock) ? Math.max(0, weightBased ? stock / 1000 : Math.floor(stock)) : 0;
};

const formatProductPrice = (amount) => {
  const price = Number(amount);
  const roundedPrice = Number.isFinite(price) ? Math.round((price + Number.EPSILON) * 100) / 100 : 0;
  return roundedPrice.toLocaleString('en-BD', { maximumFractionDigits: 2 });
};

const formatProductQuantity = (amount) => Number(amount || 0).toLocaleString('en-BD', { maximumFractionDigits: 3 });

const ProductCard = React.memo(({
  prod,
  cartItems,
  addToCart,
  updateCartQty, // সরাসরি কার্ড থেকে +/- করার জন্য নতুন প্রপ
  setAppliedCoupon,
  onOpenDetails,
  wishlistItems,
  toggleWishlist,
  setIsCartOpen,
  showCartActions = true,
  viewMode = 'card',
}) => {
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [packageQuantities, setPackageQuantities] = useState({});
  const [selectedPackageColor, setSelectedPackageColor] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isMediaSlideshowActive, setIsMediaSlideshowActive] = useState(false);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const shareRef = useRef(null);

  const productId = prod._id || prod.id;
  const unit = prod.attributes?.unit || prod.unit || 'piece';
  const weightBased = Boolean(prod.attributes?.weightBased);
  const quantityStep = weightBased
    ? Math.max(0.001, Number(prod.attributes?.quantityStep) || 0.25) // সবজির জন্য ডিফল্ট ০.২৫ কেজি (২৫০ গ্রাম) সুবিধা
    : Math.max(1, Math.ceil(Number(prod.attributes?.quantityStep) || 1));

  const attributeVariants = prod.attributes?.colorVariants;
  const variants = Array.isArray(prod.colorVariants) && prod.colorVariants.length > 0
    ? prod.colorVariants
    : (Array.isArray(attributeVariants) ? attributeVariants : []);
  const variantIds = variants.map((variant) => variant.id || variant._id || '').join('|');
  
  // বাগ ফিক্স: এখানে weightBased পাস করা হয়েছে
  const firstAvailableVariant = variants.find((variant) => getVariantStock(variant, weightBased) > 0) || variants[0];
  const firstVariantId = firstAvailableVariant?.id || firstAvailableVariant?._id || '';

  const galleryMedia = prod.gallery?.length
    ? prod.gallery.map((item) => (typeof item === 'string' ? { url: item, type: 'image' } : item))
    : (prod.images || []).map((url) => ({ url, type: 'image' }));
  const cardMedia = galleryMedia[0];
  const secondaryMedia = galleryMedia[1]; // হোভার করলে দ্বিতীয় ছবি দেখানোর জন্য

  const isLiked = wishlistItems?.some((item) => (item._id || item.id) === productId);
  const productCartItems = cartItems?.filter((item) => String(item._id || item.id) === String(productId)) || [];
  const qty = productCartItems.reduce((total, item) => total + Number(item.qty || 0), 0);
  
  const stock = variants.length > 0
    ? variants.reduce((total, variant) => total + getVariantStock(variant, weightBased), 0)
    : Math.max(0, weightBased ? Number(prod.stock || 0) / 1000 : Math.floor(Number(prod.stock) || 0));
  const isOutOfStock = stock <= 0;

  const hasVariantPrices = variants.some((variant) => variant.price !== null && variant.price !== undefined && variant.price !== '');
  const cardPrice = hasVariantPrices
    ? Math.min(...variants.map((variant) => Number(variant.price ?? prod.price) || 0))
    : Number(prod.price || 0);
  const discountPercentage = getProductDiscountPercentage(prod);
  const marketPrice = Number(prod.compareAtPrice ?? prod.attributes?.compareAtPrice) || 0;

  // মাল্টি-ভেন্ডর ও ক্যাটাগরি স্পেসিফিক তথ্য
  const vendorName = prod.vendor?.shopName || prod.sellerName || null;
  const warrantyInfo = prod.attributes?.warranty || prod.warranty || null;
  const isPerishable = Boolean(prod.attributes?.isPerishable || prod.category?.slug === 'vegetables' || prod.category?.slug === 'food');
  const rating = Number(prod.rating || prod.averageRating || 0);
  const reviewCount = Number(prod.reviewCount || prod.totalReviews || 0);

  const siteOrigin =
    typeof window === 'undefined'
      ? process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:5174'
      : window.location.origin;
  const shareUrl = `${siteOrigin}/product/${encodeURIComponent(productId || '')}`;
  const productHref = isValidProductId(productId) ? `/product/${encodeURIComponent(productId)}` : null;
  const shareText = `${prod.name} — ৳${formatProductPrice(prod.price)}`;

  useEffect(() => {
    if (!isShareOpen) return;
    const handleClickOutside = (event) => {
      if (shareRef.current && !shareRef.current.contains(event.target)) {
        setIsShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isShareOpen]);

  useEffect(() => {
    setSelectedVariantId(String(firstVariantId));
    setQuantity(quantityStep);
  }, [firstVariantId, productId, quantityStep, variantIds]);

  useEffect(() => {
    setActiveMediaIndex(0);
    setIsMediaSlideshowActive(false);
  }, [productId, galleryMedia.length]);

  useEffect(() => {
    if (!isMediaSlideshowActive || galleryMedia.length < 2) return undefined;
    const slideshowTimer = window.setInterval(() => {
      setActiveMediaIndex((currentIndex) =>
        (currentIndex + 1) % galleryMedia.length
      );
    }, 1800);
    return () => window.clearInterval(slideshowTimer);
  }, [isMediaSlideshowActive, galleryMedia.length]);

  const copyLink = async (e) => {
    e.stopPropagation();
    if (!isValidProductId(productId)) {
      setShareMessage('Cannot generate share link');
      return;
    }
    const textToCopy = `${shareText}\n${shareUrl}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setShareMessage('Link copied!');
    } catch {
      setShareMessage('Failed to copy');
    }
  };

  const shareTo = async (e, platform) => {
    e.stopPropagation();
    if (!isValidProductId(productId)) return;
    if (platform === 'instagram') {
      if (navigator.share) {
        try {
          await navigator.share({ title: prod.name, text: shareText, url: shareUrl });
        } catch { /* closed */ }
      } else {
        await copyLink(e);
      }
      return;
    }
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    const urls = {
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    };
    window.open(urls[platform], '_blank', 'noopener,noreferrer,width=640,height=560');
  };

  const selectedVariant = variants.find((variant) => String(variant.id || variant._id || '') === selectedVariantId);
  const selectedStock = selectedVariant ? getVariantStock(selectedVariant, weightBased) : stock;
  const selectedInCartQty = productCartItems
    .filter((item) => String(item.variantId || item.variant_id || '') === selectedVariantId && (item.unit || 'piece') === unit)
    .reduce((total, item) => total + Number(item.qty || 0), 0);
  const availableStock = Math.max(0, selectedStock - selectedInCartQty);
  const hasVariantPrice = selectedVariant?.price !== null && selectedVariant?.price !== undefined && selectedVariant?.price !== '';
  const selectedUnitPrice = hasVariantPrice ? Number(selectedVariant.price) : Number(prod.price || 0);
  const selectedVariantLabel = selectedVariant ? [selectedVariant.color, selectedVariant.size].filter(Boolean).join(' / ') : null;

  const getVariantCartQuantity = (variantId) => productCartItems.reduce((total, item) => {
    if (item.isPackage) {
      return total + (item.packageItems || []).reduce((packageTotal, packageItem) => (
        String(packageItem.variantId || '') === String(variantId) && (packageItem.unit || 'piece') === unit
          ? packageTotal + Number(packageItem.qty || 0) * Number(item.qty || 1)
          : packageTotal
      ), 0);
    }

    return String(item.variantId || item.variant_id || '') === String(variantId) && (item.unit || 'piece') === unit
      ? total + Number(item.qty || 0)
      : total;
  }, 0);
  const packageColors = [...variants.reduce((colors, variant) => {
    const name = String(variant.color || '').trim();
    const key = name.toLowerCase();
    if (name && !colors.has(key)) {
      colors.set(key, {
        name,
        colorCode: variant.colorCode || '#64748b',
        available: 0,
      });
    }
    if (name) {
      const color = colors.get(key);
      color.available += Math.max(
        0,
        getVariantStock(variant, weightBased) - getVariantCartQuantity(variant.id || variant._id || ''),
      );
    }
    return colors;
  }, new Map()).values()];
  const visiblePackageVariants = variants.filter((variant) => {
    const color = String(variant.color || '').trim();
    return packageColors.length
      ? color.toLowerCase() === selectedPackageColor.toLowerCase()
      : !color;
  });
  const packageItems = variants
    .map((variant) => {
      const variantId = String(variant.id || variant._id || '');
      const selectedQuantity = Number(packageQuantities[variantId]) || 0;
      const variantLabel = [variant.color, variant.size].filter(Boolean).join(' / ') || 'Variant';
      return {
        variantId,
        variantLabel,
        qty: selectedQuantity,
        unit,
        price: Number(variant.price ?? prod.price) || 0,
        available: Math.max(0, getVariantStock(variant, weightBased) - getVariantCartQuantity(variantId)),
      };
    })
    .filter((item) => item.qty > 0);
  const packageTotal = packageItems.reduce((total, item) => total + item.price * item.qty, 0);
  const packageQuantity = packageItems.reduce((total, item) => total + item.qty, 0);

  useEffect(() => {
    if (!isOptionsOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOptionsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOptionsOpen]);

  // ভ্যারিয়েন্ট না থাকলে সরাসরি কার্ড থেকে কার্টে যোগ করার ফাংশন
  const handleDirectQuickAdd = (e) => {
    e.stopPropagation();
    if (variants.length > 0) {
      setIsOptionsOpen(true);
      return;
    }
    if (availableStock >= quantityStep) {
      addToCart(prod, quantityStep, {
        variantId: null,
        variantLabel: null,
        unit,
        price: Number(prod.price || 0),
      });
    }
  };

  const applyCoupon = async (event) => {
    event.preventDefault();
    setCouponError('');
    setCouponMessage('');
    setIsApplyingCoupon(true);
    try {
      const currentSubtotal = (cartItems || []).reduce(
        (total, item) => total + Number(item.price || 0) * Number(item.qty || 0),
        0,
      );
      const modalSubtotal = variants.length > 0
        ? packageTotal
        : selectedUnitPrice * Number(quantity || 0);
      const nextSubtotal = currentSubtotal + modalSubtotal;
      const { data } = await couponAPI.validate(couponCode.trim(), nextSubtotal);
      const coupon = data.data;
      setAppliedCoupon?.(coupon);
      setCouponCode(coupon.code);
      setCouponMessage('Coupon applied to your order.');
    } catch (error) {
      setCouponError(Object.values(error.response?.data?.errors || {}).flat()[0] || error.response?.data?.message || 'Invalid coupon.');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const addSelectedOptions = () => {
    if (variants.length > 0) {
      if (!packageItems.length || packageItems.length !== variants.filter((variant) => (
        Number(packageQuantities[String(variant.id || variant._id || '')]) > 0
      )).length) return;
      if (packageItems.some((item) => (
        item.qty > item.available
        || Math.abs(item.qty / quantityStep - Math.round(item.qty / quantityStep)) > 1e-8
      ))) return;
      addToCart(prod, 1, {
        isPackage: true,
        packageItems,
        unit: 'package',
        price: packageTotal,
        basePrice: Number(prod.price) || 0,
      });
      setIsCartOpen?.(true);
      setIsOptionsOpen(false);
      setPackageQuantities({});
      return;
    }

    const quantityUnits = Number(quantity) / quantityStep;
    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0 || Number(quantity) > availableStock
      || Math.abs(quantityUnits - Math.round(quantityUnits)) > 1e-8) return;
    addToCart(prod, Number(quantity), {
      variantId: selectedVariant?.id || selectedVariant?._id || null,
      variantLabel: selectedVariantLabel,
      unit,
      price: selectedUnitPrice,
    });
    setIsOptionsOpen(false);
  };

  const raisedText3D = {
    textShadow: isHovered
      ? '0 2px 0 rgba(15, 23, 42, 0.24), 2px 6px 10px rgba(15, 23, 42, 0.30)'
      : '0 1px 0 rgba(15, 23, 42, 0.18), 1.5px 4px 7px rgba(15, 23, 42, 0.22)',
  };

  const raisedPrice3D = {
    textShadow: isHovered
      ? '0 2px 0 rgba(154, 52, 18, 0.28), 2px 6px 11px rgba(15, 23, 42, 0.32)'
      : '0 1px 0 rgba(154, 52, 18, 0.20), 1.5px 4px 8px rgba(15, 23, 42, 0.24)',
  };

  const getBottomShellStyle = () => {
    const idleShadow = qty > 0
      ? '0 5px 0 rgba(194, 65, 12, 0.22), 3px 16px 22px rgba(15, 23, 42, 0.28), 0 20px 36px -8px rgba(234, 88, 12, 0.38)'
      : '0 5px 0 rgba(148, 163, 184, 0.28), 3px 16px 22px rgba(15, 23, 42, 0.28), 0 20px 36px -8px rgba(15, 23, 42, 0.24)';

    const hoverShadow = qty > 0
      ? '0 8px 0 rgba(194, 65, 12, 0.24), 6px 24px 34px rgba(15, 23, 42, 0.36), 0 28px 46px -8px rgba(234, 88, 12, 0.48)'
      : '0 8px 0 rgba(148, 163, 184, 0.30), 6px 24px 34px rgba(15, 23, 42, 0.36), 0 28px 46px -8px rgba(15, 23, 42, 0.30)';

    return {
      background: 'transparent',
      boxShadow: isHovered ? hoverShadow : idleShadow,
    };
  };

  const getBottomBorderStyle = () => {
    const borderColor = qty > 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(148, 163, 184, 0.52)';
    return {
      borderLeft: `1.5px solid ${borderColor}`,
      borderRight: `1.5px solid ${borderColor}`,
      borderBottom: `1.5px solid ${borderColor}`,
      borderTop: 'none',
      WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, transparent 44%, #000 72%, #000 100%)',
      maskImage: 'linear-gradient(to bottom, transparent 0%, transparent 44%, #000 72%, #000 100%)',
    };
  };

  const activeMedia = isMediaSlideshowActive
    ? galleryMedia[activeMediaIndex] || cardMedia
    : (isHovered && secondaryMedia?.type === 'image' ? secondaryMedia : cardMedia);

  const productPreview = (
    <>
      <div
        style={{
          filter: isHovered
            ? 'drop-shadow(2px 10px 14px rgba(15, 23, 42, 0.26))'
            : 'drop-shadow(1px 6px 9px rgba(15, 23, 42, 0.16))',
        }}
        className={`relative border-0 bg-transparent overflow-hidden flex items-center justify-center transition-all duration-300 ${
          viewMode === 'list' ? 'mb-0 h-20 w-20 shrink-0 rounded-xl' : 'mb-3 aspect-square w-full rounded-xl'
        }`}
      >
        {/* ক্যাটাগরি ব্যাজ (সবজি/ফ্রেশ বা ইলেকট্রনিক্স ওয়ারেন্টি) */}
        <div className="absolute top-1.5 left-1.5 z-20 flex flex-col gap-1">
          {isPerishable && (
            <span className="rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-xs">
              Fresh
            </span>
          )}
          {warrantyInfo && (
            <span className="flex items-center gap-1 rounded-md bg-blue-600/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm backdrop-blur-xs">
              <FaShieldAlt size={9} /> {warrantyInfo}
            </span>
          )}
        </div>



        {galleryMedia.length > 1 && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setActiveMediaIndex(0);
              setIsMediaSlideshowActive((active) => !active);
            }}
            className={`absolute right-0 top-0 z-30 flex h-8 w-8 items-center justify-center rounded-full   shadow-lg backdrop-blur-md transition ${
              isMediaSlideshowActive
                ? 'bg-orange-600/20 hover:bg-orange-700'
                : 'bg-slate-950/5 hover:bg-slate-950/10'
            }`}
            aria-label={isMediaSlideshowActive ? 'Pause product image slideshow' : 'Play product image slideshow'}
            title={isMediaSlideshowActive ? 'Pause slideshow' : 'Play slideshow'}
          >
            {isMediaSlideshowActive ? <FaPause size={11} /> : <FaPlay size={11} />}
          </button>
        )}

        {activeMedia?.type === 'video' ? (
          <video
            src={activeMedia.url}
            aria-label={`${prod.name} product video`}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="relative z-10 block h-full w-full object-contain object-left-bottom"
          />
        ) : activeMedia?.url ? (
          <img
            src={getCardImageUrl(activeMedia)}
            data-original-src={activeMedia.url}
            alt={prod.name}
            loading="lazy"
            decoding="async"
            onError={(event) => {
              const originalUrl = event.currentTarget.dataset.originalSrc;
              if (originalUrl && !event.currentTarget.dataset.fallbackAttempted) {
                event.currentTarget.dataset.fallbackAttempted = 'true';
                event.currentTarget.src = originalUrl;
              }
            }}
            className="relative z-10 block h-full w-full object-contain object-left-bottom transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span style={raisedText3D} className="relative z-10 text-xl font-extrabold text-slate-300">
            AmarBazar
          </span>
        )}
      </div>

      <div
        className={`transition-transform duration-300 ${viewMode === 'list' ? 'min-w-0 flex-1' : 'px-1'}`}
      >
        {/* মাল্টি-ভেন্ডর দোকানের নাম ও রেটিং */}
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          {vendorName ? (
            <span className="flex items-center gap-1 truncate font-medium text-slate-600">
              <FaStore className="shrink-0 text-orange-500" size={10} />
              <span className="truncate">{vendorName}</span>
            </span>
          ) : (
            <span />
          )}

          {rating > 0 && (
            <span className="flex shrink-0 items-center gap-0.5 font-semibold text-amber-600">
              <FaStar size={10} />
              {rating.toFixed(1)}
              {reviewCount > 0 && <span className="text-slate-400 font-normal">({reviewCount})</span>}
            </span>
          )}
        </div>

        <h4
          style={raisedText3D}
          className="font-bold text-slate-800 text-sm sm:text-base mb-1 truncate"
        >
          {prod.name}
        </h4>

        <p
          style={raisedText3D}
          className={`text-xs mb-1.5 ${isOutOfStock ? 'text-red-500 font-semibold' : 'text-slate-600 font-medium'}`}
        >
          {isOutOfStock ? 'Out of stock' : `Stock: ${formatProductQuantity(stock)} ${unit}`}
        </p>

        <p className="text-orange-600 font-extrabold text-sm flex items-center gap-2 flex-wrap">
          <span style={raisedPrice3D}>
            {hasVariantPrices ? '' : ''}৳ {formatProductPrice(cardPrice)}{weightBased ? ' kg' : ''}
          </span>
          {!hasVariantPrices && discountPercentage > 0 && marketPrice > 0 && (
            <span className="text-xs font-semibold text-slate-400 line-through">
              ৳ {formatProductPrice(marketPrice)}
            </span>
          )}
          {!hasVariantPrices && discountPercentage > 0 && (
            <span
              style={{
                textShadow: '0 1px 0 rgba(127, 29, 29, 0.55)',
                boxShadow: '0 3px 0 #991b1b, 2px 7px 10px rgba(127, 29, 29, 0.28)',
              }}
              className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white"
            >

              -{discountPercentage}%
            </span>
          )}
          
        </p>
      </div>
    </>
  );

  const previewWrapperClass = `relative z-20 border-0 bg-transparent p-0 text-left cursor-pointer ${
    viewMode === 'list' ? 'flex min-w-0 flex-1 items-center gap-4' : 'w-full'
  }`;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`product-card-surface group relative overflow-hidden rounded-2xl bg-transparent
        ${viewMode === 'list' ? 'flex flex-row items-center gap-4 p-0' : 'flex flex-col justify-between p-0'}`}
      style={{
        backgroundColor: 'transparent',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 rounded-2xl"
        style={{
          opacity: 0.1,
          backgroundImage: `url("${PRODUCT_CARD_BACKGROUND}")`,
          backgroundPosition: 'center',
          backgroundSize: '100% 100%',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div aria-hidden="true" style={getBottomShellStyle()} className="pointer-events-none absolute inset-0 z-0 rounded-2xl transition-all duration-300" />
      <div aria-hidden="true" style={getBottomBorderStyle()} className="pointer-events-none absolute inset-0 z-10 rounded-2xl transition-all duration-300" />

      {!onOpenDetails && productHref ? (
        <Link href={productHref} className={previewWrapperClass}>
          {productPreview}
        </Link>
      ) : (
        <button type="button" onClick={() => onOpenDetails?.(prod)} className={previewWrapperClass}>
          {productPreview}
        </button>
      )}

      <div
        className={`flex items-center justify-between relative z-20 transition-transform duration-300 ${
          viewMode === 'list' ? 'shrink-0 pl-4' : 'mt-2 pt-2'
        }`}
      >
        <div className="flex ml-auto mr-1 sm:mr-2 relative" ref={shareRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(prod);
            }}
            style={{ boxShadow: '1.5px 4px 8px rgba(15, 23, 42, 0.22)' }}
            className="flex h-8 w-8 sm:h-9 sm:w-9 mr-1 items-center justify-center rounded-full bg-white/90 border border-slate-200/80 text-slate-700 hover:scale-105 transition-transform"
            aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            {isLiked ? <FaHeart className="text-red-500" /> : <FaRegHeart />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShareMessage('');
              setIsShareOpen((open) => !open);
            }}
            style={{ boxShadow: '1.5px 4px 8px rgba(15, 23, 42, 0.22)' }}
            aria-label={`Share ${prod.name}`}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/90 border border-slate-200/80 text-slate-700 hover:scale-105 transition-transform"
          >
            <FaShareAlt size={13} />
          </button>

          {isShareOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-9 -right-1 z-30 w-11 rounded-3xl border border-white/20 p-1.5 bg-slate-900/10 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="flex flex-col gap-2">
                <button type="button" onClick={(e) => shareTo(e, 'whatsapp')} aria-label="Share on WhatsApp" className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500 text-white hover:scale-105 transition-transform"><FaWhatsapp /></button>
                <button type="button" onClick={(e) => shareTo(e, 'facebook')} aria-label="Share on Facebook" className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white hover:scale-105 transition-transform"><FaFacebookF /></button>
                <button type="button" onClick={(e) => shareTo(e, 'twitter')} aria-label="Share on X" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white hover:scale-105 transition-transform"><FaTwitter /></button>
                <button type="button" onClick={(e) => shareTo(e, 'instagram')} aria-label="Share on Instagram" className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 text-white hover:scale-105 transition-transform"><FaInstagram /></button>
                <button type="button" onClick={copyLink} aria-label="Copy link" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-700 hover:scale-105 transition-transform"><FaCopy size={13} /></button>
              </div>
              {shareMessage && <p className="mt-2 text-[10px] font-medium text-emerald-300 text-center">{shareMessage}</p>}
            </div>
          )}
        </div>

        {showCartActions ? (
          <div className="relative p-1 flex items-center gap-1">
            {/* ভ্যারিয়েন্ট না থাকলে এবং কার্টে ইতিমধ্যেই অ্যাড করা থাকলে সরাসরি +/- বাটন দেখাবে */}
            {variants.length === 0 && qty > 0 && updateCartQty ? (
              <div className="flex items-center rounded-full border border-orange-300 bg-orange-50 px-1.5 py-1 shadow-sm">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateCartQty(productId, Math.max(0, Number((qty - quantityStep).toFixed(3))));
                  }}
                  aria-label="Decrease quantity"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-orange-700 hover:bg-orange-100"
                >
                  <FaMinus size={10} />
                </button>
                <span className="px-2 text-xs font-bold text-orange-900">
                  {formatProductQuantity(qty)} {weightBased ? 'kg' : ''}
                </span>
                <button
                  type="button"
                  disabled={qty + quantityStep > stock}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateCartQty(productId, Number((qty + quantityStep).toFixed(3)));
                  }}
                  aria-label="Increase quantity"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-40"
                >
                  <FaPlus size={10} />
                </button>
                
                
              </div>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock}
                aria-label={qty > 0 ? 'Choose product options' : 'Add to cart'}
                onClick={variants.length === 0 && qty === 0 ? handleDirectQuickAdd : (e) => {
                  e.stopPropagation();
                  setPackageQuantities({});
                  setSelectedPackageColor(String(firstAvailableVariant?.color || packageColors[0]?.name || '').trim());
                  setIsOptionsOpen(true);
                }}
                style={{ boxShadow: '1.5px 4px 8px rgba(15, 23, 42, 0.22)' }}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-700 transition-transform hover:scale-105 hover:border-orange-200 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9"
              >
                {qty > 0 ? (
                  <span className="text-xs font-bold">{formatProductQuantity(qty)}</span>
                ) : (
                  <FaShoppingCart size={13} />
                )}
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(prod);
            }}
            className="px-3 py-1.5 sm:py-2 rounded-xl bg-red-50 text-red-600 text-xs sm:text-sm font-semibold"
          >
            Remove
          </button>
        )}
      </div>

      {/* Options Modal */}
      {isOptionsOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6" onClick={() => setIsOptionsOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`product-options-title-${productId}`}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {variants.length > 0 ? (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-800">Package contents</h3>
                  <p className="text-xs text-slate-500">Choose variants from each color for your package</p>
                </div>
                {packageColors.length > 0 && (
                  <div className="mb-4">
                    <p className="mb-2 text-sm font-semibold text-slate-700">
                      Color: <span className="font-normal">{packageColors.find((color) => color.name.toLowerCase() === selectedPackageColor.toLowerCase())?.name || 'Select color'}</span>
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
                            title={`${color.name}: ${formatProductQuantity(color.available)} ${unit} available`}
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                              isActive
                                ? 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-200'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300'
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                              style={{ backgroundColor: color.colorCode }}
                              aria-hidden="true"
                            />
                            <span>{color.name}</span>
                            <span className="text-[10px] text-slate-500">{formatProductQuantity(color.available)}</span>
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
                    {visiblePackageVariants.map((variant, index) => {
                      const variantId = String(variant.id || variant._id || '');
                      const available = Math.max(0, getVariantStock(variant, weightBased) - getVariantCartQuantity(variantId));
                      const label = [variant.color, variant.size].filter(Boolean).join(' / ') || `Variant ${index + 1}`;
                      const variantPrice = Number(variant.price ?? prod.price) || 0;
                      return (
                        <div key={variantId || index} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:gap-4 sm:px-4">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{label}</p>
                            <p className="mt-0.5 text-xs text-slate-500 sm:hidden">
                              ৳{formatProductPrice(variantPrice)} · {formatProductQuantity(available)} {unit} available
                            </p>
                          </div>
                          <span className="hidden text-sm font-medium text-slate-700 sm:block">৳{formatProductPrice(variantPrice)}</span>
                          <span className="hidden text-xs text-slate-500 sm:block">{formatProductQuantity(available)} {unit}</span>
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
                  <div className="mt-3 rounded-xl bg-orange-50 p-3">
                    <p className="text-xs font-bold text-orange-900">Selected package</p>
                    <ul className="mt-2 space-y-1">
                      {packageItems.map((item) => (
                        <li key={item.variantId} className="flex justify-between gap-3 text-xs text-slate-700">
                          <span>{item.variantLabel} × {formatProductQuantity(item.qty)} {unit}</span>
                          <span className="shrink-0 font-semibold">৳{formatProductPrice(item.price * item.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 flex justify-between border-t border-orange-200 pt-2 text-sm font-bold text-orange-900">
                      <span>Package total ({formatProductQuantity(packageQuantity)} {unit})</span>
                      <span>৳{formatProductPrice(packageTotal)}</span>
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
              <label className="mt-5 block text-sm font-semibold text-slate-700">
                Quantity ({unit})
                <input
                  type="number"
                  min={quantityStep}
                  max={availableStock}
                  step={quantityStep}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5"
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">Available: {formatProductQuantity(availableStock)} {unit}</span>
              </label>
              </>
            )}

            <form onSubmit={applyCoupon} className="mt-5 rounded-xl bg-slate-50 p-3">
              <label className="block text-sm font-semibold text-slate-700" htmlFor={`coupon-code-${productId}`}>Order coupon</label>
              <div className="mt-2 flex gap-2">
                <input id={`coupon-code-${productId}`} value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="Enter coupon code" className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                <button type="submit" disabled={isApplyingCoupon || !couponCode.trim()} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{isApplyingCoupon ? 'Checking…' : 'Apply'}</button>
              </div>
              {couponError && <p role="alert" className="mt-2 text-xs text-red-600">{couponError}</p>}
              {couponMessage && <p role="status" className="mt-2 text-xs text-emerald-700">{couponMessage}</p>}
            </form>
            </div>
            <div className="border-t border-slate-200 p-4 sm:p-6">
            <button
              type="button"
              onClick={addSelectedOptions}
              disabled={variants.length > 0
                ? !packageItems.length || packageItems.some((item) => item.qty > item.available || Math.abs(item.qty / quantityStep - Math.round(item.qty / quantityStep)) > 1e-8)
                : !availableStock || Number(quantity) <= 0 || Number(quantity) > availableStock || Math.abs(Number(quantity) / quantityStep - Math.round(Number(quantity) / quantityStep)) > 1e-8}
              className="mt-5 w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {variants.length > 0
                ? `Add Package · ৳${formatProductPrice(packageTotal)}`
                : `Add ${quantity || 0} ${unit} to cart`}
            </button>
            </div>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;
