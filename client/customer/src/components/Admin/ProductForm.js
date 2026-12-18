import { useCallback, useEffect, useState } from 'react';
import { FileVideo, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { brandAPI, categoryAPI, productAPI, uploadAPI } from '../../services/apiService';
import { getProductDiscountPercentage } from '../../utils/productPricing';

const blankVariant = () => ({ color: '', size: '', colorCode: '#64748b', price: '', stock: 0, images: [] });
const blankSpecification = () => ({ label: '', value: '' });
const createVariantId = () => globalThis.crypto?.randomUUID?.()
  || `variant-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const blankProduct = { 
  name: '', 
  brand: '', 
  sku: '', 
  costPrice: '',
  profitType: 'fixed',
  profitValue: '0',
  discountPercentage: '0',
  stock: 0, 
  unit: 'piece',
  quantityStep: 1,
  weightBased: false,
  category: '', 
  description: '', 
  images: [], 
  gallery: [],
  highlights: [], 
  specifications: [], 
  colorVariants: [] 
};

const roundToCents = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

const calculateProductPricing = ({ costPrice, profitType, profitValue, discountPercentage }) => {
  const cost = Number(costPrice);
  const profit = Number(profitValue);
  const discount = Number(discountPercentage);

  const hasAtMostTwoDecimals = (amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8;
  if ([cost, profit].some((amount) => !Number.isFinite(amount) || amount < 0 || !hasAtMostTwoDecimals(amount))
    || !Number.isInteger(discount) || discount < 0 || discount > 100) {
    return { isValid: false, marketPrice: 0, finalPrice: 0 };
  }

  const marketPrice = roundToCents(cost + (profitType === 'percentage' ? cost * profit / 100 : profit));
  const discountAmount = roundToCents(marketPrice * discount / 100);

  return {
    isValid: true,
    marketPrice,
    finalPrice: roundToCents(Math.max(0, marketPrice - discountAmount)),
  };
};

const buildCategoryTree = (categories) => {
  const categoriesById = new Map(
    categories.map((category) => [category.id, { ...category, children: [] }]),
  );
  const roots = [];

  categoriesById.forEach((category) => {
    const parent = categoriesById.get(category.parent_id);
    if (parent) {
      parent.children.push(category);
    } else {
      roots.push(category);
    }
  });

  return roots;
};

const ProductForm = ({ product, onSaved, onCancel }) => {
  const [form, setForm] = useState(blankProduct);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const pricing = calculateProductPricing(form);

  useEffect(() => {
    if (!product) {
      setForm(blankProduct);
      return;
    }

    const currentPrice = Number(product.price || 0);
    const marketPrice = Number(product.compareAtPrice ?? product.attributes?.compareAtPrice ?? currentPrice);
    const weightBased = Boolean(product.attributes?.weightBased);

    setForm({
      ...blankProduct,
      ...product,
      costPrice: Number(product.cost_price ?? product.price ?? 0).toFixed(2),
      profitType: product.profit_type || 'fixed',
      profitValue: Number(product.profit_value ?? Math.max(0, marketPrice - currentPrice)).toFixed(2),
      discountPercentage: getProductDiscountPercentage(product),
      category: product.category_id || product.category?.id || product.category?._id || '',
      brand: product.brand_id || product.brand?.id || product.brand?._id || '',
      unit: weightBased ? 'kg' : (product.attributes?.unit || 'piece'),
      quantityStep: weightBased ? 0.001 : Math.max(1, Math.ceil(Number(product.attributes?.quantityStep) || 1)),
      weightBased,
      stock: weightBased ? Number(product.stock || 0) / 1000 : (product.stock || 0),
      images: product.images || [],
      gallery: product.gallery?.length ? product.gallery : (product.images || []).map((url) => ({ url, type: 'image' })),
      highlights: product.highlights || [],
      specifications: product.specifications || [],
      colorVariants: (product.colorVariants || product.attributes?.colorVariants || []).map((variant) => ({
        ...variant,
        id: variant.id || variant._id || createVariantId(),
        size: variant.size || '',
        price: variant.price ?? '',
        stock: weightBased ? Number(variant.stock || 0) / 1000 : variant.stock,
        images: variant.images || [],
      })),
    });
  }, [product]);

  useEffect(() => {
    categoryAPI.getAll()
      .then(({ data }) => setCategories(buildCategoryTree(data || [])))
      .catch(() => setError('Categories could not be loaded.'));
    brandAPI.getAll()
      .then(({ data }) => setBrands(data.brands || []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Brands could not be loaded.'));
  }, []);

  const uploadFiles = useCallback(async (files) => {
    if (!files?.length) return [];
    setIsUploading(true); 
    setError('');
    try {
      return await Promise.all([...files].map(async (file) => (await uploadAPI.uploadImage(file)).data.imageUrl));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Image upload failed. Please use JPG, PNG or WEBP under 8 MB.');
      return [];
    } finally { 
      setIsUploading(false); 
    }
  }, []);

  const updateVariant = (index, patch) => {
    setForm((current) => ({
      ...current,
      colorVariants: current.colorVariants.map((variant, variantIndex) => 
        variantIndex === index ? { ...variant, ...patch } : variant
      )
    }));
  };

  const addGalleryImages = async (files) => {
    if (!files?.length) return;
    setIsUploading(true);
    setError('');
    try {
      const media = await Promise.all([...files].map(async (file) => {
        const { data } = await uploadAPI.uploadProductMedia(file);
        return { url: data.url, type: data.type };
      }));
      setForm((current) => ({
        ...current,
        gallery: [...current.gallery, ...media],
        images: [...current.images, ...media.filter((item) => item.type === 'image').map((item) => item.url)],
      }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Media upload failed. Images up to 8 MB and videos up to 50 MB are supported.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeGalleryItem = (index) => {
    const removed = form.gallery[index];
    setForm((current) => ({
      ...current,
      gallery: current.gallery.filter((_, itemIndex) => itemIndex !== index),
      images: removed?.type === 'image' ? current.images.filter((image) => image !== removed.url) : current.images,
    }));
  };

  const addVariantImages = async (index, files) => {
    const images = await uploadFiles(files);
    if (images.length) {
      setForm((current) => ({
        ...current,
        colorVariants: current.colorVariants.map((variant, variantIndex) => 
          variantIndex === index ? { ...variant, images: [...variant.images, ...images] } : variant
        )
      }));
    }
  };

  const removeVariantImage = (variantIndex, imageIndex) => {
    setForm((current) => ({
      ...current,
      colorVariants: current.colorVariants.map((variant, idx) => {
        if (idx !== variantIndex) return variant;
        return {
          ...variant,
          images: variant.images.filter((_, imgIdx) => imgIdx !== imageIndex)
        };
      })
    }));
  };

  const renderCategories = (nodes, prefix = '') => 
    nodes.flatMap((node) => [
      <option key={node._id || node.id} value={node._id || node.id}>{prefix}{node.name}</option>, 
      ...(node.children?.length ? renderCategories(node.children, `${prefix}— `) : [])
    ]);

  const submit = async (event) => {
    event.preventDefault(); 
    setError('');

    if (!form.name.trim() || !form.category || !pricing.isValid) {
      return setError('Enter valid prices with no more than 2 decimal places. Discount must be between 0 and 100 percent.');
    }
    if (form.weightBased
      ? (!Number.isFinite(Number(form.quantityStep)) || Number(form.quantityStep) <= 0 || Number(form.quantityStep) > 1)
      : (!Number.isInteger(Number(form.quantityStep)) || Number(form.quantityStep) < 1)) {
      return setError(form.weightBased ? 'Weight step must be greater than 0 and no more than 1 kg.' : 'Quantity step must be a positive whole number.');
    }
    if (form.weightBased && Math.abs(Number(form.quantityStep) * 1000 - Math.round(Number(form.quantityStep) * 1000)) > 1e-8) {
      return setError('Weight step can have no more than 3 decimal places.');
    }

    const variantNames = new Set();
    for (const variant of form.colorVariants) {
      const color = String(variant.color || '').trim().toLocaleLowerCase();
      const size = String(variant.size || '').trim().toLocaleLowerCase();
      if (!color && !size) return setError('Each variant needs a colour, a size, or both.');
      const key = `${color}::${size}`;
      if (variantNames.has(key)) return setError('Duplicate colour and size combinations are not allowed.');
      variantNames.add(key);
      if (variant.price !== '' && (!Number.isFinite(Number(variant.price)) || Number(variant.price) < 0
        || Math.abs(Number(variant.price) * 100 - Math.round(Number(variant.price) * 100)) > 1e-8)) {
        return setError('Variant prices must be valid and have no more than 2 decimal places.');
      }
      if (form.weightBased && (!Number.isFinite(Number(variant.stock)) || Number(variant.stock) < 0
        || Math.abs(Number(variant.stock) * 1000 - Math.round(Number(variant.stock) * 1000)) > 1e-8)) {
        return setError('Weight-based stock can have no more than 3 decimal places.');
      }
    }
    if (form.weightBased && (!Number.isFinite(Number(form.stock)) || Number(form.stock) < 0
      || Math.abs(Number(form.stock) * 1000 - Math.round(Number(form.stock) * 1000)) > 1e-8)) {
      return setError('Weight-based stock can have no more than 3 decimal places.');
    }

    setIsSaving(true);
    try {
      const stockToStorage = (value) => form.weightBased
        ? Math.round(Number(value || 0) * 1000)
        : Number(value || 0);
      const totalStock = form.colorVariants.length > 0
        ? form.colorVariants.reduce((acc, curr) => acc + stockToStorage(curr.stock), 0)
        : stockToStorage(form.stock);

      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || null,
        image_url: form.images[0] || null,
        description: form.description,
        price: pricing.finalPrice,
        cost_price: Number(form.costPrice),
        profit_type: form.profitType,
        profit_value: Number(form.profitValue),
        discount_percentage: Number(form.discountPercentage),
        stock: totalStock,
        category_id: form.category,
        brand_id: form.brand || null,
        attributes: {
          unit: form.weightBased ? 'kg' : form.unit,
          quantityStep: Number(form.quantityStep),
          weightBased: form.weightBased,
          compareAtPrice: pricing.marketPrice,
          images: form.images,
          gallery: form.gallery,
          highlights: form.highlights,
          specifications: form.specifications,
          colorVariants: form.colorVariants.map((variant) => ({
            ...variant,
            price: variant.price === '' ? null : Number(variant.price),
            stock: stockToStorage(variant.stock),
          })),
        },
      };

      const { data } = product ? await productAPI.update(product._id, payload) : await productAPI.create(payload);
      onSaved(data);
    } catch (requestError) { 
      setError(requestError.response?.data?.message || 'Product could not be saved.'); 
    } finally { 
      setIsSaving(false); 
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <div>
        <h2 className="text-xl font-bold text-slate-800">{product ? 'Edit product' : 'Add new product'}</h2>
        <p className="mt-1 text-sm text-slate-500">Set variant prices and stock, or enable fractional kilogram pricing for weight-based products.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-lg border p-3 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={form.weightBased}
            onChange={(event) => setForm({
              ...form,
              weightBased: event.target.checked,
              unit: event.target.checked ? 'kg' : (form.unit === 'kg' ? 'piece' : form.unit),
              quantityStep: event.target.checked ? 0.001 : 1,
            })}
          />
          Sell by weight (price per kg; stock entered in kg)
        </label>
        {!form.weightBased && (
          <label className="text-sm font-medium text-slate-700">
            Sales unit
            <select value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5">
              {['piece', 'kg', 'g', 'litre', 'ml', 'pack', 'dozen'].map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm font-medium text-slate-700">
          {form.weightBased ? 'Minimum weight increment (kg)' : 'Quantity step'}
          <input min={form.weightBased ? '0.001' : '1'} max="999999" step={form.weightBased ? '0.001' : '1'} type="number" value={form.quantityStep} onChange={(event) => setForm({ ...form, quantityStep: event.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
        </label>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Product name
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Category
          <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1.5 w-full rounded-lg border bg-white p-2.5">
            <option value="">Select a category</option>
            {renderCategories(categories)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Brand
          <select value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="mt-1.5 w-full rounded-lg border bg-white p-2.5">
            <option value="">No brand</option>
            {brands.map((brand) => (
              <option key={brand.id || brand._id} value={brand.id || brand._id}>{brand.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          SKU
          <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Product cost (৳)
          <input required min="0" step="0.01" type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
        </label>
        <div className="text-sm font-medium text-slate-700">
          Profit
          <div className="mt-1.5 flex gap-2">
            <input required min="0" step="0.01" type="number" value={form.profitValue} onChange={(e) => setForm({ ...form, profitValue: e.target.value })} className="w-full rounded-lg border p-2.5" aria-label="Profit amount or percentage" />
            <select value={form.profitType} onChange={(e) => setForm({ ...form, profitType: e.target.value })} className="rounded-lg border bg-white p-2.5" aria-label="Profit type">
              <option value="fixed">৳</option>
              <option value="percentage">%</option>
            </select>
          </div>
        </div>
        <label className="text-sm font-medium text-slate-700">
          Discount (%)
          <input required min="0" max="100" step="1" type="number" value={form.discountPercentage} onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Market price (cost + profit)</p>
              <p className="mt-1 font-semibold text-slate-800">৳{pricing.marketPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}{form.weightBased ? ' / kg' : ''}</p>
          </div>
          <div className="rounded-lg bg-orange-50 p-3">
            <p className="text-xs text-slate-500">Final price ({form.discountPercentage || 0}% discount)</p>
            <p className="mt-1 font-semibold text-orange-700">৳{pricing.finalPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}{form.weightBased ? ' / kg' : ''}</p>
          </div>
        </div>
        
        {form.colorVariants.length === 0 && (
          <label className="text-sm font-medium text-slate-700">
            Total stock {form.weightBased ? '(kg)' : ''}
            <input min="0" step={form.weightBased ? '0.001' : '1'} type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" />
          </label>
        )}
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Full description
        <textarea rows="5" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 w-full rounded-lg border p-2.5" placeholder="Product benefits, material, use and care instructions" />
      </label>

      {/* Product Gallery */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Product gallery</h3>
          <label className="cursor-pointer rounded-lg border border-orange-200 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50">
            <ImagePlus className="mr-1 inline" size={16} />Add photos/videos
            <input hidden multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/ogg" type="file" onChange={(e) => { addGalleryImages(e.target.files); e.target.value = ''; }} />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          {form.gallery.map((item, index) => (
            <div key={`${item.url}-${index}`} className="relative h-20 w-24 overflow-hidden rounded-lg bg-slate-900">
              {item.type === 'video' ? <video src={item.url} className="h-full w-full object-cover" muted preload="metadata" /> : <img src={item.url} alt="Product upload" className="h-full w-full object-cover" />}
              {item.type === 'video' && <span className="absolute bottom-1 left-1 rounded bg-black/70 p-1 text-white"><FileVideo size={13} /></span>}
              <button type="button" aria-label="Remove media" onClick={() => removeGalleryItem(index)} className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Color Variants */}
      <section className="rounded-xl border border-slate-200 p-4">
        <div className="mb-3 flex justify-between items-center">
          <div>
            <h3 className="font-semibold text-slate-800">Colour/size combinations, price and stock</h3>
            <p className="text-xs text-slate-500">Add one row per sellable combination. Leave variant price empty to use the product price.</p>
          </div>
          <button type="button" onClick={() => setForm({ ...form, colorVariants: [...form.colorVariants, { ...blankVariant(), id: createVariantId() }] })} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
          <Plus size={16} /> Add variant
          </button>
        </div>

        {form.colorVariants.map((variant, index) => (
          <div key={index} className="mb-3 rounded-lg bg-slate-50 p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_70px_100px_100px_auto]">
              <input placeholder="Colour name" value={variant.color} onChange={(e) => updateVariant(index, { color: e.target.value })} className="rounded-lg border p-2 bg-white" />
              <input placeholder="Size (e.g. S, M, 42)" value={variant.size} onChange={(e) => updateVariant(index, { size: e.target.value })} className="rounded-lg border p-2 bg-white" />
              <input aria-label="Colour swatch" type="color" value={variant.colorCode || '#64748b'} onChange={(e) => updateVariant(index, { colorCode: e.target.value })} className="h-10 w-full rounded border cursor-pointer" />
              <input min="0" step="0.01" type="number" value={variant.price ?? ''} onChange={(e) => updateVariant(index, { price: e.target.value })} className="rounded-lg border p-2 bg-white" placeholder="Selling price (৳)" aria-label="Variant selling price" />
              <input min="0" step={form.weightBased ? '0.001' : '1'} type="number" value={variant.stock} onChange={(e) => updateVariant(index, { stock: e.target.value })} className="rounded-lg border p-2 bg-white" placeholder={form.weightBased ? 'Stock (kg)' : 'Stock'} aria-label="Variant stock" />
              <button type="button" onClick={() => setForm({ ...form, colorVariants: form.colorVariants.filter((_, variantIndex) => variantIndex !== index) })} className="text-red-600 flex items-center justify-center">
                <Trash2 size={18} />
              </button>
            </div>
            
            {/* Main Upload Button converted to match Gallery style */}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Photos for {[variant.color, variant.size].filter(Boolean).join(' / ') || 'this variant'}</span>
              <label className="cursor-pointer rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 flex items-center">
                <ImagePlus className="mr-1 inline" size={14} /> Upload photos
                <input hidden multiple accept="image/jpeg,image/png,image/webp" type="file" onChange={(e) => addVariantImages(index, e.target.files)} />
              </label>
            </div>

            {/* Variant Image Previews with Delete Option */}
            <div className="mt-2 flex flex-wrap gap-2">
              {variant.images.map((image, imageIndex) => (
                <div key={`${image}-${imageIndex}`} className="relative h-16 w-16">
                  <img src={image} alt={variant.color} className="h-full w-full rounded-lg object-cover" />
                  <button type="button" onClick={() => removeVariantImage(index, imageIndex)} className="absolute -right-1.5 -top-1.5 rounded-full bg-red-600 p-1 text-white">
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Highlights */}
      <section>
        <div className="mb-2 flex justify-between items-center">
          <h3 className="font-semibold text-slate-800">Key highlights</h3>
          <button type="button" onClick={() => setForm({ ...form, highlights: [...form.highlights, ''] })} className="text-sm font-semibold text-indigo-600">+ Add</button>
        </div>
        {form.highlights.map((highlight, index) => (
          <div className="mb-2 flex gap-2 items-center" key={index}>
            <input value={highlight} onChange={(e) => setForm({ ...form, highlights: form.highlights.map((item, itemIndex) => itemIndex === index ? e.target.value : item) })} className="w-full rounded-lg border p-2" placeholder="e.g. 100% cotton" />
            <button type="button" onClick={() => setForm({ ...form, highlights: form.highlights.filter((_, itemIndex) => itemIndex !== index) })} className="text-red-600">
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </section>

      {/* Specifications */}
      <section>
        <div className="mb-2 flex justify-between items-center">
          <h3 className="font-semibold text-slate-800">Specifications</h3>
          <button type="button" onClick={() => setForm({ ...form, specifications: [...form.specifications, blankSpecification()] })} className="text-sm font-semibold text-indigo-600">+ Add</button>
        </div>
        {form.specifications.map((specification, index) => (
          <div className="mb-2 flex gap-2 items-center" key={index}>
            <input value={specification.label} onChange={(e) => setForm({ ...form, specifications: form.specifications.map((item, itemIndex) => itemIndex === index ? { ...item, label: e.target.value } : item) })} className="w-1/2 rounded-lg border p-2" placeholder="Label" />
            <input value={specification.value} onChange={(e) => setForm({ ...form, specifications: form.specifications.map((item, itemIndex) => itemIndex === index ? { ...item, value: e.target.value } : item) })} className="w-1/2 rounded-lg border p-2" placeholder="Value" />
            <button type="button" onClick={() => setForm({ ...form, specifications: form.specifications.filter((_, itemIndex) => itemIndex !== index) })} className="text-red-600">
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </section>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 border-t pt-5">
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 font-semibold">Cancel</button>
        <button disabled={isSaving || isUploading} className="rounded-lg bg-orange-500 px-5 py-2 font-semibold text-white disabled:opacity-60 flex items-center">
          {(isSaving || isUploading) && <Loader2 className="mr-2 inline animate-spin" size={16} />}
          {product ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
