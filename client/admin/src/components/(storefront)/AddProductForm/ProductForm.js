import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Star, X } from 'lucide-react';
import { brandAPI, categoryAPI, productAPI, uploadAPI } from '../../../services/apiService';
import { getProductDiscountPercentage } from '../../../utils/productPricing';
import ProductBasicsSection from './sections/ProductBasicsSection';
import ProductPricingSection from './sections/ProductPricingSection';
import VariantMatrixSection from './sections/VariantMatrixSection';
import ProductDocumentsSection from './sections/ProductDocumentsSection';
import ProductGallerySection from './sections/ProductGallerySection';
import ProductContentSection from './sections/ProductContentSection';
import ProductSeoSection from './sections/ProductSeoSection';
import WarrantyDateSection from './sections/WarrantyDateSection';
import AddProductDetails from './sections/addProductDetails';

const createId = (prefix = 'id') =>
  globalThis.crypto?.randomUUID?.() || `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const blankSpecification = () => ({ label: '', value: '' });
const blankDocument = () => ({
  id: createId('doc'),
  title: '',
  docType: 'warranty', // 'warranty' | 'certificate' | 'license' | 'manual' | 'spec_sheet' | 'other'
  url: '',
  fileName: '',
  notes: '',
});

const PRODUCT_FORM_SECTION_KEYS = [
  'gallery',
  'basics',
  'pricing',
  'variants',
  'warranty',
  'documents',
  'content',
  'seo',
];

const findCategoryName = (nodes, categoryId) => {
  for (const node of nodes) {
    if (String(node.id || node._id) === String(categoryId)) return node.name;
    const childName = findCategoryName(node.children || [], categoryId);
    if (childName) return childName;
  }
  return '';
};

const ProductFormSection = ({
  title,
  completed,
  locked,
  busy,
  saving,
  summary,
  onSave,
  onEdit,
  children,
}) => (
  completed ? (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold text-slate-800">
          <Check size={17} className="text-emerald-600" />
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
        >
          <Pencil size={13} /> Edit
        </button>
      </div>
      {summary}
    </section>
  ) : (
    <div className="space-y-2">
      {children}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {locked && (
          <p className="text-xs text-slate-500">প্রথমে Basic Information সেভ করুন।</p>
        )}
        <button
          type="button"
          onClick={onSave}
          disabled={busy || locked}
          className="ml-auto flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {saving ? 'Saving...' : 'Save section'}
        </button>
      </div>
    </div>
  )
);

const ProductSectionSummary = ({ items }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {items.map(([label, value]) => (
      <div key={label} className="min-w-0">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-0.5 line-clamp-3 break-words text-sm text-slate-800">
          {value === null || value === undefined || value === '' ? 'Not set' : value}
        </dd>
      </div>
    ))}
  </dl>
);

const blankProduct = {
  name: '',
  brand: '',
  sku: '',
  category: '',
  productType: 'fashion', // 'fashion' | 'electronics' | 'grocery' | 'general'
  status: 'published',
  isFeatured: false,
  productionDate: '',
  expiryDate: '',
  warrantyManagement: {
    type: 'no_warranty',
    duration: '',
    coverage: '',
  },

  // Pricing & Tax
  costPrice: '',
  profitType: 'fixed',
  profitValue: '0',
  discountPercentage: '0',
  discountType: 'percentage',
  discountAmount: '0',
  taxPercentage: '0',

  // Inventory & Unit
  stock: 0,
  lowStockAlert: 5,
  unit: 'piece',
  customUnit: '',
  pricingUnitAmount: '',
  quantityStep: 1,
  minOrderQty: 1,
  maxOrderQty: '',
  weightBased: false,

  // Dynamic Color-Price Map: { [colorName]: { colorCode: '#...', price: '1200' } }
  colorPriceMap: {},

  // Fashion Sizes
  selectedSizes: ['S', 'M', 'L', 'XL'],

  // Electronics System / Configuration & Included Items
  electronicsConfig: {
    systemSpec: 'Standard Edition',
    osOrPlatform: '',
    powerOrVoltage: '',
    warrantyDuration: '1 Year',
    warrantyType: 'brand',
    inTheBoxItems: ['Main Unit', 'User Manual', 'Warranty Card'],
  },

  // Grocery Meta
  groceryMeta: {
    expiryDate: '',
    shelfLife: '',
    storageType: 'room_temp',
    isOrganic: false,
    isPerishable: true,
  },

  // Multi-Vendor Documents
  documents: [],

  // Media, Content & SEO
  description: '',
  images: [],
  gallery: [],
  highlights: [],
  specifications: [],
  colorVariants: [],
  tags: [],
  seoTitle: '',
  seoDescription: '',
};

const roundToCents = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

const calculateProductPricing = ({ costPrice, profitType, profitValue, discountPercentage, discountType = 'percentage', discountAmount = 0, taxPercentage = 0 }) => {
  const cost = Number(costPrice);
  const profit = Number(profitValue);
  const discount = Number(discountType === 'fixed' ? discountAmount : discountPercentage);
  const tax = Number(taxPercentage || 0);

  const hasAtMostTwoDecimals = (amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
  if (
    [cost, profit, tax, discount].some((amount) => !Number.isFinite(amount) || amount < 0 || !hasAtMostTwoDecimals(amount)) ||
    discount < 0 ||
    (discountType === 'percentage' && (!Number.isInteger(discount) || discount > 100))
  ) {
    return { isValid: false, marketPrice: 0, finalPrice: 0, priceWithTax: 0 };
  }

  const marketPrice = roundToCents(cost + (profitType === 'percentage' ? (cost * profit) / 100 : profit));
  const discountValue = discountType === 'fixed'
    ? roundToCents(Math.min(discount, marketPrice))
    : roundToCents((marketPrice * discount) / 100);
  const finalPrice = roundToCents(Math.max(0, marketPrice - discountValue));
  const priceWithTax = roundToCents(finalPrice + (finalPrice * tax) / 100);

  return { isValid: true, marketPrice, finalPrice, priceWithTax };
};

const buildCategoryTree = (categories) => {
  const categoriesById = new Map(categories.map((category) => [category.id, { ...category, children: [] }]));
  const roots = [];
  categoriesById.forEach((category) => {
    const parent = categoriesById.get(category.parent_id);
    if (parent) parent.children.push(category);
    else roots.push(category);
  });
  return roots;
};

const createFormState = (product) => {
  if (!product) return blankProduct;

  const currentPrice = Number(product.price || 0);
  const marketPrice = Number(product.compareAtPrice ?? product.attributes?.compareAtPrice ?? currentPrice);
  const weightBased = Boolean(product.attributes?.weightBased);
  const existingVariants = (product.colorVariants || product.attributes?.colorVariants || []).map((v) => ({
    ...v,
    id: v.id || v._id || createId('var'),
    color: v.color || '',
    colorCode: v.colorCode || '#64748b',
    size: v.size || '',
    systemOption: v.systemOption || '',
    sku: v.sku || '',
    price: v.price ?? '',
    stock: weightBased ? Number(v.stock || 0) / 1000 : v.stock || 0,
    images: v.images || [],
  }));

  const derivedColorMap = product.attributes?.colorPriceMap || {};
  existingVariants.forEach((v) => {
    if (v.color && !derivedColorMap[v.color]) {
      derivedColorMap[v.color] = {
        colorCode: v.colorCode || '#64748b',
        price: v.price !== '' && v.price !== null ? String(v.price) : '',
      };
    }
  });

  const savedUnit = product.attributes?.unit || (weightBased ? 'kg' : 'piece');
  const standardUnits = ['piece', 'pack', 'gram', 'kg', 'litre', 'box', 'dozen', 'bottle', 'packet', 'jar'];
  const unit = standardUnits.includes(savedUnit) ? savedUnit : 'custom';

  return {
    ...blankProduct,
    ...product,
    productType: product.attributes?.productType || 'general',
    status: product.status || product.attributes?.status || 'published',
    isFeatured: Boolean(product.is_featured || product.attributes?.isFeatured),
    productionDate: product.attributes?.productionDate || '',
    expiryDate: product.attributes?.expiryDate || product.attributes?.groceryMeta?.expiryDate || '',
    warrantyManagement: {
      type: product.attributes?.warrantyManagement?.type || 'no_warranty',
      duration: product.attributes?.warrantyManagement?.duration || '',
      coverage: product.attributes?.warrantyManagement?.coverage || '',
    },
    costPrice: Number(product.cost_price ?? product.price ?? 0).toFixed(2),
    profitType: product.profit_type || 'fixed',
    profitValue: Number(product.profit_value ?? Math.max(0, marketPrice - currentPrice)).toFixed(2),
    discountPercentage: getProductDiscountPercentage(product),
    discountType: product.attributes?.discountType || 'percentage',
    discountAmount: String(product.attributes?.discountAmount ?? 0),
    taxPercentage: String(product.tax_percentage ?? product.attributes?.taxPercentage ?? 0),
    category: product.category_id || product.category?.id || product.category?._id || '',
    brand: product.brand_id || product.brand?.id || product.brand?._id || '',
    unit,
    customUnit: unit === 'custom' ? savedUnit : '',
    pricingUnitAmount: product.attributes?.pricingUnitAmount || '',
    quantityStep: weightBased ? 0.001 : Math.max(1, Math.ceil(Number(product.attributes?.quantityStep) || 1)),
    minOrderQty: product.attributes?.minOrderQty || 1,
    maxOrderQty: product.attributes?.maxOrderQty || '',
    lowStockAlert: product.low_stock_alert ?? product.attributes?.lowStockAlert ?? 5,
    weightBased,
    stock: weightBased ? Number(product.stock || 0) / 1000 : product.stock || 0,
    colorPriceMap: derivedColorMap,
    selectedSizes: product.attributes?.selectedSizes || ['S', 'M', 'L', 'XL'],
    electronicsConfig: {
      ...blankProduct.electronicsConfig,
      ...(product.attributes?.electronicsConfig || {}),
    },
    groceryMeta: { ...blankProduct.groceryMeta, ...(product.attributes?.groceryMeta || {}) },
    documents: product.attributes?.documents || [],
    images: product.images || [],
    gallery: product.gallery?.length
      ? product.gallery
      : (product.images || []).map((url) => ({ url, type: 'image' })),
    highlights: product.highlights || [],
    specifications: product.specifications || [],
    colorVariants: existingVariants,
    tags: product.tags || product.attributes?.tags || [],
    seoTitle: product.seo_title || product.attributes?.seoTitle || '',
    seoDescription: product.seo_description || product.attributes?.seoDescription || '',
  };
};

const ProductForm = ({ product, onSaved, onCancel }) => {
  const [form, setForm] = useState(() => createFormState(product));
  const initialProductId = product?._id || product?.id || '';
  const [savedProductId, setSavedProductId] = useState(initialProductId);
  const [completedSections, setCompletedSections] = useState(() =>
    initialProductId
      ? Object.fromEntries(PRODUCT_FORM_SECTION_KEYS.map((sectionKey) => [sectionKey, true]))
      : {}
  );
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  // Color + Dynamic Color Price Input
  const [newColorName, setNewColorName] = useState('');
  const [newColorCode, setNewColorCode] = useState('#1e293b');
  const [newColorPrice, setNewColorPrice] = useState('');

  // Custom Size & Electronics System/Item Inputs
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [systemOptions, setSystemOptions] = useState(['Standard System', 'Pro / Advanced System']);
  const [newSystemOption, setNewSystemOption] = useState('');
  const [newBoxItem, setNewBoxItem] = useState('');

  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savingSection, setSavingSection] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showDetailsPreview, setShowDetailsPreview] = useState(false);
  const [error, setError] = useState('');
  const pricing = calculateProductPricing(form);

  useEffect(() => {
    categoryAPI
      .getAllForAdmin()
      .then(({ data }) => setCategories(buildCategoryTree((data || []).filter((c) => c.is_active !== false))))
      .catch(() => setError('Categories could not be loaded.'));

    brandAPI
      .getAllForAdmin()
      .then(({ data }) => setBrands((data || []).filter((b) => b.is_active !== false)))
      .catch((err) => setError(err.response?.data?.message || 'Brands could not be loaded.'));
  }, []);

  const handleCategoryChange = (categoryId) => {
    const findCategoryName = (nodes) => {
      for (const node of nodes) {
        if (String(node.id || node._id) === String(categoryId)) return node.name.toLowerCase();
        if (node.children?.length) {
          const found = findCategoryName(node.children);
          if (found) return found;
        }
      }
      return '';
    };

    const catName = findCategoryName(categories);
    let detectedType = form.productType;
    if (/(food|grocery|vegetable|fruit|fish|meat|oil|rice|সবজি|খাবার)/.test(catName)) {
      detectedType = 'grocery';
    } else if (/(electronic|phone|mobile|laptop|gadget|tv|appliance|system)/.test(catName)) {
      detectedType = 'electronics';
    } else if (/(fashion|cloth|shirt|pant|hijab|saree|shoe|dress|পোশাক)/.test(catName)) {
      detectedType = 'fashion';
    }

    setForm((prev) => ({ ...prev, category: categoryId, productType: detectedType }));
  };

  const generateSKU = () => {
    const prefix = (form.name || 'PRD').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'PRD';
    const randomCode = Math.floor(100000 + Math.random() * 900000);
    setForm((prev) => ({ ...prev, sku: `${prefix}-${randomCode}` }));
  };

  // Add Color + Immediately bind a dynamic price for this color & sync existing variants with that color
  const addColorWithPrice = () => {
    const color = newColorName.trim();
    if (!color) return;

    const priceVal = newColorPrice !== '' ? String(newColorPrice) : pricing.finalPrice ? String(pricing.finalPrice) : '';

    setForm((prev) => {
      const updatedMap = {
        ...prev.colorPriceMap,
        [color]: { colorCode: newColorCode, price: priceVal },
      };

      // If variants with this color already exist, dynamically update their price & colorCode
      const updatedVariants = prev.colorVariants.map((v) =>
        v.color.trim().toLowerCase() === color.toLowerCase()
          ? { ...v, colorCode: newColorCode, price: priceVal !== '' ? Number(priceVal) : v.price }
          : v
      );

      return {
        ...prev,
        colorPriceMap: updatedMap,
        colorVariants: updatedVariants,
      };
    });

    setNewColorName('');
    setNewColorPrice('');
  };

  // When a color's price changes in the Color Pricing bar, dynamically update matching variants too
  const handleColorRuleChange = (color, patch) => {
    setForm((prev) => {
      const currentRule = prev.colorPriceMap[color] || { colorCode: '#64748b', price: '' };
      const nextRule = { ...currentRule, ...patch };
      const nextMap = { ...prev.colorPriceMap, [color]: nextRule };

      const nextVariants = prev.colorVariants.map((v) => {
        if (v.color.trim().toLowerCase() !== color.toLowerCase()) return v;
        return {
          ...v,
          colorCode: nextRule.colorCode,
          price: patch.price !== undefined ? (patch.price === '' ? '' : Number(patch.price)) : v.price,
        };
      });

      return { ...prev, colorPriceMap: nextMap, colorVariants: nextVariants };
    });
  };

  const removeColorRule = (color) => {
    setForm((prev) => {
      const nextMap = { ...prev.colorPriceMap };
      delete nextMap[color];
      return { ...prev, colorPriceMap: nextMap };
    });
  };

  const toggleSize = (size) => {
    setForm((prev) => {
      const exists = prev.selectedSizes.includes(size);
      return {
        ...prev,
        selectedSizes: exists ? prev.selectedSizes.filter((s) => s !== size) : [...prev.selectedSizes, size],
      };
    });
  };

  const addCustomSize = () => {
    const clean = customSizeInput.trim();
    if (!clean) return;
    if (!form.selectedSizes.includes(clean)) {
      setForm((prev) => ({ ...prev, selectedSizes: [...prev.selectedSizes, clean] }));
    }
    setCustomSizeInput('');
  };

  // Build Combinations dynamically based on productType (Fashion Sizes vs Electronics Systems vs General)
  const handleBuildCombinations = () => {
    const colors = Object.keys(form.colorPriceMap);
    const activeColors = colors.length ? colors : ['Standard'];

    let secondaryDimensions = [''];
    if (form.productType === 'fashion') {
      secondaryDimensions = form.selectedSizes.length ? form.selectedSizes : ['Free Size'];
    } else if (form.productType === 'electronics') {
      secondaryDimensions = systemOptions.length ? systemOptions : ['Standard System'];
    } else if (form.selectedSizes.length) {
      secondaryDimensions = form.selectedSizes;
    }

    const existingByKey = new Map(
      form.colorVariants.map((v) => [
        `${v.color.trim().toLowerCase()}::${(v.size || v.systemOption || '').trim().toLowerCase()}`,
        v,
      ])
    );

    const generated = [];
    activeColors.forEach((color) => {
      const colorRule = form.colorPriceMap[color] || { colorCode: '#64748b', price: '' };
      secondaryDimensions.forEach((sec) => {
        const key = `${color.trim().toLowerCase()}::${sec.trim().toLowerCase()}`;
        if (existingByKey.has(key)) {
          const existing = existingByKey.get(key);
          generated.push({
            ...existing,
            colorCode: colorRule.colorCode,
            price: existing.price !== '' && existing.price !== null ? existing.price : colorRule.price,
          });
        } else {
          const baseSku = form.sku || (form.name || 'PRD').slice(0, 3).toUpperCase();
          const cTag = color !== 'Standard' ? `-${color.replace(/\s+/g, '').slice(0, 4).toUpperCase()}` : '';
          const sTag = sec ? `-${sec.replace(/\s+/g, '').slice(0, 6).toUpperCase()}` : '';
          generated.push({
            id: createId('var'),
            color: color === 'Standard' ? '' : color,
            colorCode: colorRule.colorCode,
            size: form.productType === 'fashion' ? sec : '',
            systemOption: form.productType === 'electronics' ? sec : '',
            sku: `${baseSku}${cTag}${sTag}`,
            price: colorRule.price !== '' ? Number(colorRule.price) : pricing.finalPrice || '',
            stock: 0,
            images: [],
          });
        }
      });
    });

    setForm((prev) => ({ ...prev, colorVariants: generated }));
  };

  const updateVariant = (id, patch) => {
    setForm((current) => ({
      ...current,
      colorVariants: current.colorVariants.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const removeVariant = (id) => {
    setForm((current) => ({
      ...current,
      colorVariants: current.colorVariants.filter((v) => v.id !== id),
    }));
  };

  // Media & Document Uploads
  const uploadFiles = useCallback(async (files) => {
    if (!files?.length) return [];
    setIsUploading(true);
    setError('');
    try {
      return await Promise.all(
        [...files].map(async (file) => {
          const { data } = await uploadAPI.uploadProductMedia(file);
          return { url: data.url, type: data.type, name: file.name };
        })
      );
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
      return [];
    } finally {
      setIsUploading(false);
    }
  }, []);

  const addGalleryImages = async (files) => {
    if (!files?.length) return;
    const uploaded = await uploadFiles(files);
    if (!uploaded.length) return;
    setForm((current) => ({
      ...current,
      gallery: [...current.gallery, ...uploaded.map((u) => ({ url: u.url, type: u.type }))],
      images: [...current.images, ...uploaded.filter((u) => u.type === 'image').map((u) => u.url)],
    }));
  };

  const setAsPrimaryImage = (imageUrl) => {
    setForm((current) => ({
      ...current,
      images: [imageUrl, ...current.images.filter((img) => img !== imageUrl)],
    }));
  };

  const removeGalleryItem = (index) => {
    const removed = form.gallery[index];
    setForm((current) => ({
      ...current,
      gallery: current.gallery.filter((_, i) => i !== index),
      images: removed?.type === 'image' ? current.images.filter((img) => img !== removed.url) : current.images,
    }));
  };

  const addVariantImages = async (color, files) => {
    const uploaded = await uploadFiles(files);
    const imgs = uploaded.filter((u) => u.type === 'image').map((u) => u.url);
    if (!imgs.length) return;
    setForm((current) => ({
      ...current,
      colorPriceMap: {
        ...current.colorPriceMap,
        [color]: {
          ...(current.colorPriceMap[color] || {}),
          images: [...(current.colorPriceMap[color]?.images || []), ...imgs],
        },
      },
      colorVariants: current.colorVariants.map((variant) =>
        variant.color === color
          ? { ...variant, images: [...(variant.images || []), ...imgs] }
          : variant
      ),
    }));
  };

  const removeVariantImage = (color, imgIndex) => {
    setForm((current) => ({
      ...current,
      colorPriceMap: {
        ...current.colorPriceMap,
        [color]: {
          ...(current.colorPriceMap[color] || {}),
          images: (current.colorPriceMap[color]?.images || []).filter((_, index) => index !== imgIndex),
        },
      },
      colorVariants: current.colorVariants.map((variant) =>
        variant.color === color
          ? { ...variant, images: (variant.images || []).filter((_, index) => index !== imgIndex) }
          : variant
      ),
    }));
  };

  const handleDocumentFileUpload = async (docId, files) => {
    const file = files?.[0];
    if (!file) return;
    const uploaded = await uploadFiles([file]);
    if (!uploaded[0]) return;
    setForm((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId ? { ...d, url: uploaded[0].url, fileName: file.name, title: d.title || file.name } : d
      ),
    }));
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleaned = tagInput.trim().replace(/,$/, '');
      if (cleaned && !form.tags.includes(cleaned)) {
        setForm((prev) => ({ ...prev, tags: [...prev.tags, cleaned] }));
      }
      setTagInput('');
    }
  };

  const renderCategories = (nodes, prefix = '') =>
    nodes.flatMap((node) => [
      <option key={node._id || node.id} value={node._id || node.id}>
        {prefix}
        {node.name}
      </option>,
      ...(node.children?.length ? renderCategories(node.children, `${prefix}— `) : []),
    ]);

  const buildProductPayload = (status = form.status) => {
    const stockToStorage = (value) =>
      form.weightBased ? Math.round(Number(value || 0) * 1000) : Number(value || 0);

    const totalStock =
      form.colorVariants.length > 0
        ? form.colorVariants.reduce((acc, curr) => acc + stockToStorage(curr.stock), 0)
        : stockToStorage(form.stock);

    return {
      name: form.name.trim(),
      sku: form.sku.trim() || null,
      image_url: form.images[0] || null,
      description: form.description,
      status,
      is_featured: form.isFeatured,
      price: pricing.finalPrice,
      cost_price: Number(form.costPrice),
      profit_type: form.profitType,
      profit_value: Number(form.profitValue),
      discount_percentage: Number(form.discountPercentage),
      discount_type: form.discountType,
      discount_amount: form.discountType === 'fixed' ? Number(form.discountAmount || 0) : 0,
      tax_percentage: Number(form.taxPercentage || 0),
      stock: totalStock,
      low_stock_alert: Number(form.lowStockAlert || 0),
      category_id: form.category,
      brand_id: form.brand || null,
      tags: form.tags,
      seo_title: form.seoTitle.trim() || form.name.trim(),
      seo_description: form.seoDescription.trim(),
      attributes: {
        productType: form.productType,
        unit: form.unit === 'custom' ? form.customUnit.trim() : form.unit,
        customUnit: form.unit === 'custom' ? form.customUnit.trim() : '',
        pricingUnitAmount: form.pricingUnitAmount.trim(),
        quantityStep: Number(form.quantityStep),
        minOrderQty: Number(form.minOrderQty || 1),
        maxOrderQty: form.maxOrderQty ? Number(form.maxOrderQty) : null,
        weightBased: form.weightBased,
        productionDate: form.productionDate || null,
        expiryDate: form.expiryDate || null,
        warrantyManagement: form.warrantyManagement,
        compareAtPrice: pricing.marketPrice,
        discountType: form.discountType,
        discountAmount: form.discountType === 'fixed' ? Number(form.discountAmount || 0) : 0,
        priceWithTax: pricing.priceWithTax,
        colorPriceMap: form.colorPriceMap,
        selectedSizes: form.selectedSizes,
        systemOptions,
        electronicsConfig: form.productType === 'electronics' ? form.electronicsConfig : null,
        groceryMeta: form.productType === 'grocery'
          ? {
              ...form.groceryMeta,
              expiryDate: form.expiryDate || form.groceryMeta.expiryDate,
            }
          : null,
        documents: form.documents.filter((d) => d.title || d.url),
        images: form.images,
        gallery: form.gallery,
        highlights: form.highlights.filter(Boolean),
        specifications: form.specifications.filter((s) => s.label && s.value),
        colorVariants: form.colorVariants.map((v) => ({
          ...v,
          price: v.price === '' || v.price === null ? null : Number(v.price),
          stock: stockToStorage(v.stock),
        })),
      },
    };
  };

  const saveSection = async (sectionKey) => {
    const currentProductId = product?._id || product?.id || savedProductId;
    setError('');

    if (isUploading) {
      setError('ফাইল আপলোড শেষ হলে সেকশনটি সেভ করুন।');
      return;
    }

    if (sectionKey === 'basics' && (!form.name.trim() || !form.category)) {
      setError('প্রোডাক্টের নাম ও ক্যাটাগরি পূরণ করে Basic Information সেভ করুন।');
      return;
    }

    if (
      sectionKey === 'pricing' &&
      (!form.costPrice.trim() ||
        !form.pricingUnitAmount.trim() ||
        !pricing.isValid ||
        (form.unit === 'custom' && !form.customUnit.trim()))
    ) {
      setError('সঠিক Unit Quantity, Cost Price এবং Pricing তথ্য পূরণ করুন।');
      return;
    }

    if (
      sectionKey === 'warranty' &&
      form.productionDate &&
      form.expiryDate &&
      form.expiryDate < form.productionDate
    ) {
      setError('Expiry / Best Before Date উৎপাদন তারিখের আগে হতে পারবে না।');
      return;
    }

    if (!currentProductId && sectionKey !== 'basics') {
      setError('অন্য সেকশন সেভ করার আগে Basic Information সেভ করুন।');
      return;
    }

    setIsSaving(true);
    setSavingSection(sectionKey);
    try {
      const payload = buildProductPayload(product ? form.status : 'draft');
      const response = currentProductId
        ? await productAPI.update(currentProductId, payload)
        : await productAPI.create(payload);

      if (!currentProductId) {
        const createdProductId = response.data?._id || response.data?.id;
        if (!createdProductId) {
          throw new Error('সেভ হওয়া প্রোডাক্টের ID সার্ভার থেকে পাওয়া যায়নি।');
        }
        setSavedProductId(createdProductId);
      }

      setCompletedSections((previous) => ({ ...previous, [sectionKey]: true }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'সেকশন সেভ করা যায়নি।');
    } finally {
      setIsSaving(false);
      setSavingSection('');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (isUploading) {
      return setError('ফাইল আপলোড শেষ হলে প্রোডাক্টটি সেভ করুন।');
    }

    if (PRODUCT_FORM_SECTION_KEYS.some((sectionKey) => !completedSections[sectionKey])) {
      return setError('প্রোডাক্ট সম্পন্ন করতে প্রতিটি সেকশন টিক দিয়ে সেভ করুন।');
    }

    if (
      !form.name.trim() ||
      !form.category ||
      !pricing.isValid ||
      !form.pricingUnitAmount.trim() ||
      (form.unit === 'custom' && !form.customUnit.trim())
    ) {
      return setError('প্রোডাক্টের নাম, ক্যাটাগরি এবং সঠিক মূল্য প্রদান করুন।');
    }

    if (form.productionDate && form.expiryDate && form.expiryDate < form.productionDate) {
      return setError('Expiry / Best Before Date উৎপাদন তারিখের আগে হতে পারবে না।');
    }

    setIsSaving(true);
    try {
      const currentProductId = product?._id || product?.id || savedProductId;
      const payload = buildProductPayload(form.status);
      const { data } = currentProductId
        ? await productAPI.update(currentProductId, payload)
        : await productAPI.create(payload);
      onSaved(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'প্রোডাক্ট সংরক্ষণ করা যায়নি।');
    } finally {
      setIsSaving(false);
    }
  };

  const openDetailsPreview = () => {
    if (!form.name.trim() || !form.category || !pricing.isValid) {
      setError('প্রোডাক্টের নাম, ক্যাটাগরি এবং সঠিক মূল্য পূরণ করুন।');
      return;
    }
    setError('');
    setShowDetailsPreview(true);
  };

  const previewBrand = brands.find((brand) =>
    String(brand.id || brand._id) === String(form.brand)
  );
  const previewProduct = {
    _id: product?._id || product?.id || 'draft-preview',
    id: product?._id || product?.id || 'draft-preview',
    name: form.name,
    brand: previewBrand?.name || '',
    brand_id: form.brand,
    vendor: product?.vendor || null,
    price: pricing.finalPrice,
    compareAtPrice: pricing.marketPrice,
    cost_price: Number(form.costPrice || 0),
    stock: form.stock,
    sku: form.sku,
    description: form.description,
    reviews: product?.reviews || [],
    reviewsCount: product?.reviewsCount || product?.reviews?.length || 0,
    images: form.images,
    gallery: form.gallery,
    highlights: form.highlights,
    specifications: form.specifications,
    colorVariants: form.colorVariants.map((variant) => ({
      ...variant,
      stock: form.weightBased
        ? Math.round(Number(variant.stock || 0) * 1000)
        : Number(variant.stock || 0),
    })),
    attributes: {
      unit: form.unit,
      weightBased: form.weightBased,
      quantityStep: Number(form.quantityStep),
      productionDate: form.productionDate,
      expiryDate: form.expiryDate,
      warrantyManagement: form.warrantyManagement,
      colorVariants: form.colorVariants,
    },
  };
  const completedSectionCount = PRODUCT_FORM_SECTION_KEYS.filter((sectionKey) => completedSections[sectionKey]).length;
  const sectionsComplete = PRODUCT_FORM_SECTION_KEYS.every((sectionKey) => completedSections[sectionKey]);
  const hasSavedProduct = Boolean(product?._id || product?.id || savedProductId);
  const sectionSummaries = {
    gallery: (
      <div className="flex items-center gap-4">
        {form.images[0] && (
          <img src={form.images[0]} alt="Product cover" className="h-16 w-16 rounded-lg bg-white object-cover" />
        )}
        <ProductSectionSummary items={[
          ['Cover image', form.images[0] ? 'Added' : 'Not added'],
          ['Gallery items', form.gallery.length],
        ]} />
      </div>
    ),
    basics: (
      <ProductSectionSummary items={[
        ['Product name', form.name],
        ['Category', findCategoryName(categories, form.category)],
        ['Brand', previewBrand?.name],
        ['SKU', form.sku],
      ]} />
    ),
    pricing: (
      <ProductSectionSummary items={[
        ['Selling price', `৳ ${pricing.finalPrice.toFixed(2)}`],
        ['Market price', `৳ ${pricing.marketPrice.toFixed(2)}`],
        ['Pricing unit', `${form.pricingUnitAmount || '1'} ${form.unit === 'custom' ? form.customUnit || 'unit' : form.unit}`],
        ['Tax', `${form.taxPercentage || 0}%`],
      ]} />
    ),
    variants: (
      <ProductSectionSummary items={[
        ['Variants', form.colorVariants.length],
        ['Colors', Object.keys(form.colorPriceMap).join(', ')],
        ['Sizes', form.selectedSizes.join(', ')],
        ['Stock', form.stock],
      ]} />
    ),
    warranty: (
      <ProductSectionSummary items={[
        ['Warranty', form.warrantyManagement.type.replace(/_/g, ' ')],
        ['Production date', form.productionDate],
        ['Expiry date', form.expiryDate || form.groceryMeta.expiryDate],
      ]} />
    ),
    documents: (
      <ProductSectionSummary items={[
        ['Documents', form.documents.filter((document) => document.title || document.url).length],
        ['Uploaded files', form.documents.filter((document) => document.fileName).length],
      ]} />
    ),
    content: (
      <ProductSectionSummary items={[
        ['Description', form.description],
        ['Highlights', form.highlights.filter(Boolean).length],
        ['Specifications', form.specifications.filter((specification) => specification.label && specification.value).length],
      ]} />
    ),
    seo: (
      <ProductSectionSummary items={[
        ['SEO title', form.seoTitle || form.name],
        ['Tags', form.tags.join(', ')],
        ['SEO description', form.seoDescription],
      ]} />
    ),
  };

  return (
    <div className="mx-auto grid max-w-[1800px] items-start gap-6 2xl:grid-cols-[minmax(780px,1.08fr)_minmax(520px,.92fr)]">
    <form onSubmit={submit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">{product ? 'Edit Product' : 'Add New Product'}</h2>
          <p className="mt-1 text-sm text-slate-500">
            Multi-vendor catalog with color-linked pricing, apparel sizes, electronics systems, and compliance documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            <Star size={14} className="fill-amber-500 text-amber-500" /> Featured
          </label>

          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="rounded-lg border bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700"
          >
            <option value="published">Status: Published</option>
            <option value="draft">Status: Draft</option>
            <option value="archived">Status: Archived</option>
          </select>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</div>}

      <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>Saved sections</span>
          <span>{completedSectionCount} / {PRODUCT_FORM_SECTION_KEYS.length}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${(completedSectionCount / PRODUCT_FORM_SECTION_KEYS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <ProductFormSection
          title="Product Gallery"
          completed={Boolean(completedSections.gallery)}
          locked={!hasSavedProduct}
          busy={isSaving || isUploading}
          saving={savingSection === 'gallery'}
          summary={sectionSummaries.gallery}
          onSave={() => saveSection('gallery')}
          onEdit={() => setCompletedSections((previous) => ({ ...previous, gallery: false }))}
        >
          <ProductGallerySection
            form={form}
            addGalleryImages={addGalleryImages}
            setAsPrimaryImage={setAsPrimaryImage}
            removeGalleryItem={removeGalleryItem}
          />
        </ProductFormSection>
        <div className="space-y-5">
          <ProductFormSection
            title="Basic Information"
            completed={Boolean(completedSections.basics)}
            busy={isSaving || isUploading}
            saving={savingSection === 'basics'}
            summary={sectionSummaries.basics}
            onSave={() => saveSection('basics')}
            onEdit={() => setCompletedSections((previous) => ({ ...previous, basics: false }))}
          >
            <ProductBasicsSection
              form={form}
              setForm={setForm}
              categories={categories}
              brands={brands}
              handleCategoryChange={handleCategoryChange}
              renderCategories={renderCategories}
              generateSKU={generateSKU}
            />
          </ProductFormSection>
          <ProductFormSection
            title="Pricing"
            completed={Boolean(completedSections.pricing)}
            locked={!hasSavedProduct}
            busy={isSaving || isUploading}
            saving={savingSection === 'pricing'}
            summary={sectionSummaries.pricing}
            onSave={() => saveSection('pricing')}
            onEdit={() => setCompletedSections((previous) => ({ ...previous, pricing: false }))}
          >
            <ProductPricingSection form={form} setForm={setForm} pricing={pricing} />
          </ProductFormSection>
        </div>
      </div>

      <ProductFormSection
        title="Variants & Inventory"
        completed={Boolean(completedSections.variants)}
        locked={!hasSavedProduct}
        busy={isSaving || isUploading}
        saving={savingSection === 'variants'}
        summary={sectionSummaries.variants}
        onSave={() => saveSection('variants')}
        onEdit={() => setCompletedSections((previous) => ({ ...previous, variants: false }))}
      >
        <VariantMatrixSection
          form={form}
          setForm={setForm}
          pricing={pricing}
          newColorName={newColorName}
          setNewColorName={setNewColorName}
          newColorCode={newColorCode}
          setNewColorCode={setNewColorCode}
          newColorPrice={newColorPrice}
          setNewColorPrice={setNewColorPrice}
          customSizeInput={customSizeInput}
          setCustomSizeInput={setCustomSizeInput}
          systemOptions={systemOptions}
          setSystemOptions={setSystemOptions}
          newSystemOption={newSystemOption}
          setNewSystemOption={setNewSystemOption}
          newBoxItem={newBoxItem}
          setNewBoxItem={setNewBoxItem}
          addColorWithPrice={addColorWithPrice}
          handleColorRuleChange={handleColorRuleChange}
          removeColorRule={removeColorRule}
          toggleSize={toggleSize}
          addCustomSize={addCustomSize}
          handleBuildCombinations={handleBuildCombinations}
          updateVariant={updateVariant}
          removeVariant={removeVariant}
          addVariantImages={addVariantImages}
          removeVariantImage={removeVariantImage}
        />
      </ProductFormSection>
      <ProductFormSection
        title="Warranty & Date Management"
        completed={Boolean(completedSections.warranty)}
        locked={!hasSavedProduct}
        busy={isSaving || isUploading}
        saving={savingSection === 'warranty'}
        summary={sectionSummaries.warranty}
        onSave={() => saveSection('warranty')}
        onEdit={() => setCompletedSections((previous) => ({ ...previous, warranty: false }))}
      >
        <WarrantyDateSection form={form} setForm={setForm} />
      </ProductFormSection>
      <ProductFormSection
        title="Vendor & Product Documents"
        completed={Boolean(completedSections.documents)}
        locked={!hasSavedProduct}
        busy={isSaving || isUploading}
        saving={savingSection === 'documents'}
        summary={sectionSummaries.documents}
        onSave={() => saveSection('documents')}
        onEdit={() => setCompletedSections((previous) => ({ ...previous, documents: false }))}
      >
        <ProductDocumentsSection
          form={form}
          setForm={setForm}
          blankDocument={blankDocument}
          handleDocumentFileUpload={handleDocumentFileUpload}
        />
      </ProductFormSection>
      <ProductFormSection
        title="Description, Highlights & Specifications"
        completed={Boolean(completedSections.content)}
        locked={!hasSavedProduct}
        busy={isSaving || isUploading}
        saving={savingSection === 'content'}
        summary={sectionSummaries.content}
        onSave={() => saveSection('content')}
        onEdit={() => setCompletedSections((previous) => ({ ...previous, content: false }))}
      >
        <ProductContentSection form={form} setForm={setForm} blankSpecification={blankSpecification} />
      </ProductFormSection>
      <ProductFormSection
        title="Search Tags & SEO"
        completed={Boolean(completedSections.seo)}
        locked={!hasSavedProduct}
        busy={isSaving || isUploading}
        saving={savingSection === 'seo'}
        summary={sectionSummaries.seo}
        onSave={() => saveSection('seo')}
        onEdit={() => setCompletedSections((previous) => ({ ...previous, seo: false }))}
      >
        <ProductSeoSection
          form={form}
          setForm={setForm}
          tagInput={tagInput}
          setTagInput={setTagInput}
          handleAddTag={handleAddTag}
        />
      </ProductFormSection>

      {/* Actions */}
      <div className="flex justify-end gap-3 border-t pt-5">
        <button
          type="button"
          onClick={openDetailsPreview}
          className="flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 shadow-sm transition hover:border-emerald-500 hover:bg-emerald-100"
          title="Open Product Details Preview"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check size={15} />
          </span>
          Details Preview
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 font-semibold text-slate-700">
          Cancel
        </button>
        <button
          disabled={isSaving || isUploading || !sectionsComplete}
          title={!sectionsComplete ? 'প্রতিটি সেকশন টিক দিয়ে সেভ করুন।' : undefined}
          className="flex items-center rounded-lg bg-orange-500 px-6 py-2 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {(isSaving || isUploading) && <Loader2 className="mr-2 inline animate-spin" size={16} />}
          {product
            ? 'Save Changes'
            : form.status === 'published'
              ? 'Finish & Publish Product'
              : 'Finish & Save Draft'}
        </button>
      </div>
    </form>
    <aside className="hidden xl:block">
      <div className="sticky top-4 overflow-hidden rounded-3xl border border-orange-200 bg-slate-50 shadow-lg">
        <div className="flex items-center justify-between border-b border-orange-100 bg-white px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Live Product Details Preview</h3>
            <p className="text-xs text-slate-500">ফর্মে যেটা বদলাবেন, preview-তেও সঙ্গে সঙ্গে দেখাবে।</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700">LIVE</span>
        </div>
        <div className="max-h-[calc(100vh-7rem)] overflow-y-auto p-3">
          <AddProductDetails
            propProduct={previewProduct}
            productId={previewProduct._id}
            isAdmin={false}
            addToCart={() => {}}
            compact
          />
        </div>
      </div>
    </aside>
    {showDetailsPreview && (
      <div className="fixed inset-0 z-[100] bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
        <div className="mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b px-4 py-3 sm:px-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">Product Details Preview</h3>
              <p className="text-xs text-slate-500">ফর্মের পূরণ করা তথ্য এই Details layout-এ দেখুন।</p>
            </div>
            <button
              type="button"
              onClick={() => setShowDetailsPreview(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close product details preview"
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            <AddProductDetails
              propProduct={previewProduct}
              productId={previewProduct._id}
              isAdmin={false}
              addToCart={() => {}}
              onClose={() => setShowDetailsPreview(false)}
              compact
            />
          </div>
        </div>
      </div>
    )}
    </div>
  );
};

export default ProductForm;