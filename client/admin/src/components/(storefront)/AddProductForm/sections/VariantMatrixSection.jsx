import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  ImagePlus,
  Layers,
  PackagePlus,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';

const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'];

export default function VariantMatrixSection({
  form,
  setForm,
  pricing,
  newColorName,
  setNewColorName,
  newColorCode,
  setNewColorCode,
  newColorPrice,
  setNewColorPrice,
  customSizeInput,
  setCustomSizeInput,
  systemOptions,
  setSystemOptions,
  newSystemOption,
  setNewSystemOption,
  newBoxItem,
  setNewBoxItem,
  addColorWithPrice,
  handleColorRuleChange,
  removeColorRule,
  toggleSize,
  addCustomSize,
  updateVariant,
  removeVariant,
  addVariantImages,
  removeVariantImage,
}) {
  const [selectedColors, setSelectedColors] = useState([]);
  const [sizePriceMap, setSizePriceMap] = useState({});
  const [expandedColors, setExpandedColors] = useState({});
  const [bulkStock, setBulkStock] = useState('');

  const availableColors = useMemo(
    () => Object.keys(form.colorPriceMap || {}),
    [form.colorPriceMap]
  );

  const toggleColorSelection = (color) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleSelectAllColors = () => {
    if (selectedColors.length === availableColors.length) {
      setSelectedColors([]);
    } else {
      setSelectedColors(availableColors);
    }
  };

  const toggleColorExpand = (color) => {
    setExpandedColors((prev) => ({
      ...prev,
      [color]: prev[color] === false ? true : false,
    }));
  };

  const handleSizePriceChange = (size, value) => {
    setSizePriceMap((prev) => ({
      ...prev,
      [size]: value,
    }));
  };

  const generateSmartSku = (color, attr) => {
    const prefix =
      (form.name || 'PRD')
        .replace(/[^a-zA-Z0-9]/g, '')
        .substring(0, 3)
        .toUpperCase() || 'PRD';
    const col = (color || 'DEF')
      .replace(/[^a-zA-Z0-9]/g, '')
      .substring(0, 3)
      .toUpperCase();
    const spec = (attr || 'STD')
      .replace(/[^a-zA-Z0-9]/g, '')
      .substring(0, 4)
      .toUpperCase();
    const rand = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${col}-${spec}-${rand}`;
  };

  // Size Price > Color Price > Base Price
  const resolveVariantPrice = (color, attr) => {
    const sizePrice = sizePriceMap[attr];
    if (sizePrice !== undefined && sizePrice !== '' && !Number.isNaN(Number(sizePrice))) {
      return Number(sizePrice);
    }

    const colorRule = form.colorPriceMap?.[color];
    if (
      colorRule &&
      colorRule.price !== undefined &&
      colorRule.price !== '' &&
      !Number.isNaN(Number(colorRule.price))
    ) {
      return Number(colorRule.price);
    }

    return Number(pricing?.finalPrice || 0);
  };

  // নির্দিষ্ট কালারের সব ভ্যারিয়েন্টে ফাইল থেকে প্রিভিউ/ইমেজ যুক্ত করা
  const handleUploadColorPhotos = async (color, fileList) => {
    if (!fileList || fileList.length === 0) return;
    await addVariantImages(color, fileList);
  };

  // কালার লেভেল থেকে নির্দিষ্ট ইন্ডেক্সের ছবি ডিলিট করা
  const handleRemoveColorPhoto = (color, photoIndex) => {
    removeVariantImage(color, photoIndex);
  };

  const handleGenerateSelectedVariants = () => {
    const targetColors =
      selectedColors.length > 0 ? selectedColors : availableColors;

    if (targetColors.length === 0) return;

    const attrs =
      form.productType === 'electronics'
        ? systemOptions.length > 0
          ? systemOptions
          : ['Standard']
        : form.selectedSizes.length > 0
        ? form.selectedSizes
        : ['Free Size'];

    setForm((prev) => {
      const existingList = [...(prev.colorVariants || [])];

      targetColors.forEach((color) => {
        const colorRule = prev.colorPriceMap?.[color] || {};
        const colorCode = colorRule.colorCode || '#64748b';
        const colorSharedImages = colorRule.images || [];

        attrs.forEach((attr) => {
          const matchIndex = existingList.findIndex((item) => {
            const itemAttr =
              prev.productType === 'electronics'
                ? item.systemOption || item.size
                : item.size;
            return (
              item.color?.toLowerCase() === color.toLowerCase() &&
              itemAttr?.toLowerCase() === attr.toLowerCase()
            );
          });

          const computedPrice = resolveVariantPrice(color, attr);

          if (matchIndex > -1) {
            const mergedImages = Array.from(
              new Set([...(existingList[matchIndex].images || []), ...colorSharedImages])
            );
            existingList[matchIndex] = {
              ...existingList[matchIndex],
              color,
              colorCode,
              ...(prev.productType === 'electronics'
                ? { systemOption: attr }
                : { size: attr }),
              price: computedPrice,
              images: mergedImages,
            };
          } else {
            existingList.push({
              id: `${color}-${attr}-${Date.now()}-${Math.random()
                .toString(36)
                .slice(2, 6)}`,
              color,
              colorCode,
              size: prev.productType === 'electronics' ? '' : attr,
              systemOption: prev.productType === 'electronics' ? attr : '',
              sku: generateSmartSku(color, attr),
              price: computedPrice,
              stock: prev.weightBased ? 0 : 10,
              images: [...colorSharedImages],
            });
          }
        });
      });

      return {
        ...prev,
        colorVariants: existingList,
      };
    });

    setExpandedColors((prev) => {
      const next = { ...prev };
      targetColors.forEach((c) => {
        next[c] = true;
      });
      return next;
    });
  };

  const groupedByColor = useMemo(() => {
    const groups = [];
    const map = new Map();

    (form.colorVariants || []).forEach((variant) => {
      const colorKey = variant.color || 'Default';
      if (!map.has(colorKey)) {
        const colorRule = form.colorPriceMap?.[colorKey] || {};
        const sharedPhotos =
          colorRule.images?.length > 0
            ? colorRule.images
            : variant.images || [];

        const groupObj = {
          color: colorKey,
          colorCode: colorRule.colorCode || variant.colorCode || '#64748b',
          images: sharedPhotos,
          children: [],
        };
        map.set(colorKey, groupObj);
        groups.push(groupObj);
      } else {
        const existingGroup = map.get(colorKey);
        if (existingGroup.images.length === 0 && variant.images?.length > 0) {
          existingGroup.images = variant.images;
        }
      }
      map.get(colorKey).children.push(variant);
    });

    return groups;
  }, [form.colorVariants, form.colorPriceMap]);

  const fillMissingSkus = () => {
    form.colorVariants.forEach((v) => {
      if (!v.sku || !v.sku.trim()) {
        const attr =
          form.productType === 'electronics'
            ? v.systemOption || v.size
            : v.size;
        updateVariant(v.id, { sku: generateSmartSku(v.color, attr) });
      }
    });
  };

  const applyBulkStock = () => {
    if (bulkStock === '' || Number(bulkStock) < 0) return;
    form.colorVariants.forEach((v) => {
      updateVariant(v.id, { stock: Number(bulkStock) });
    });
    setBulkStock('');
  };

  const handleKeyDown = (e, callback) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      callback();
    }
  };

  const totalStock = (form.colorVariants || []).reduce(
    (sum, v) => sum + (Number(v.stock) || 0),
    0
  );

  return (
    <section className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 sm:p-5 space-y-5 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-indigo-100 pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-indigo-950">
            <Layers size={18} className="text-indigo-600" />
            Grouped Color Rows & Child Size Matrix
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            প্রতিটি কালারের রো-তেই ফটো আপলোড করা যাবে, এবং ওই কালারের আওতায় সব সাইজ আলাদা চাইল্ড রো আকারে থাকবে।
          </p>
        </div>

        {(form.colorVariants || []).length > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-1.5 border border-indigo-100 text-xs shrink-0">
            <span className="text-slate-600">
              Colors: <strong>{groupedByColor.length}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-600">
              Sizes: <strong>{form.colorVariants.length}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-600">
              Stock: <strong className="text-emerald-700">{totalStock}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Step 1: Add Color & Mark Colors */}
      <div className="rounded-lg border border-indigo-100 bg-white p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Step 1: Add Colour & Mark Colors
          </span>
          {availableColors.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAllColors}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              {selectedColors.length === availableColors.length
                ? 'Unmark All'
                : `Mark All (${availableColors.length})`}
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-[1fr_64px_170px_auto]">
          <input
            value={newColorName}
            onChange={(e) => setNewColorName(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, addColorWithPrice)}
            placeholder="Colour name (e.g. Black, Olive, Navy)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="color"
            aria-label="Colour picker"
            value={newColorCode}
            onChange={(e) => setNewColorCode(e.target.value)}
            className="h-9.5 w-full cursor-pointer rounded-lg border border-slate-300 p-0.5 bg-white"
          />
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              ৳
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={newColorPrice}
              onChange={(e) => setNewColorPrice(e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, addColorWithPrice)}
              placeholder={pricing?.finalPrice ? `${pricing.finalPrice}` : 'Color Price'}
              className="w-full rounded-lg border border-slate-300 pl-7 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={addColorWithPrice}
            disabled={!newColorName?.trim()}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} /> Add Colour
          </button>
        </div>

        {availableColors.length > 0 && (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 pt-2">
            {Object.entries(form.colorPriceMap).map(([color, rule]) => {
              const isMarked = selectedColors.includes(color);
              return (
                <div
                  key={color}
                  onClick={() => toggleColorSelection(color)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 transition select-none ${
                    isMarked
                      ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500'
                      : 'border-slate-200 bg-slate-50/70 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isMarked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isMarked && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: rule.colorCode }}
                    />
                    <span className="truncate text-xs font-bold text-slate-800" title={color}>
                      {color}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-xs font-medium text-slate-500">৳</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={rule.price}
                      onChange={(e) =>
                        handleColorRuleChange(color, { price: e.target.value })
                      }
                      placeholder={pricing?.finalPrice || 'Base'}
                      className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-orange-700 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedColors((prev) => prev.filter((c) => c !== color));
                        removeColorRule(color);
                      }}
                      className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 2A: Fashion Sizes & Size-Wise Price */}
      {form.productType === 'fashion' && (
        <div className="rounded-lg border border-purple-200 bg-white p-4 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-900">
              Step 2: Select Sizes & Set Fixed Price Per Size
            </span>
            <span className="text-xs font-medium text-purple-700">
              Selected: {form.selectedSizes.length}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_SIZES.map((sz) => {
              const active = form.selectedSizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-purple-600 bg-purple-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300 hover:bg-purple-50/50'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
            {form.selectedSizes
              .filter((sz) => !PRESET_SIZES.includes(sz))
              .map((customSz) => (
                <button
                  key={customSz}
                  type="button"
                  onClick={() => toggleSize(customSz)}
                  className="rounded-lg border border-purple-600 bg-purple-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs"
                >
                  {customSz} ×
                </button>
              ))}
          </div>

          <div className="flex gap-2 max-w-sm">
            <input
              value={customSizeInput}
              onChange={(e) => setCustomSizeInput(e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, addCustomSize)}
              placeholder="Custom size (e.g. 40, 42, 32W)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-purple-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomSize}
              disabled={!customSizeInput?.trim()}
              className="shrink-0 rounded-lg bg-purple-100 px-3.5 py-1.5 text-xs font-semibold text-purple-800 transition hover:bg-purple-200 disabled:opacity-50"
            >
              + Add Size
            </button>
          </div>

          {form.selectedSizes.length > 0 && (
            <div className="border-t border-purple-100 pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-800">
                <Tag size={12} /> সাইজ অনুযায়ী আলাদা দাম (Optional)
              </p>
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                {form.selectedSizes.map((sz) => (
                  <div
                    key={sz}
                    className="flex items-center justify-between gap-2 rounded-lg border border-purple-100 bg-purple-50/40 px-2.5 py-1.5"
                  >
                    <span className="text-xs font-bold text-purple-950">{sz}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-slate-400">৳</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={sizePriceMap[sz] ?? ''}
                        onChange={(e) => handleSizePriceChange(sz, e.target.value)}
                        placeholder="Auto"
                        className="w-20 rounded border border-purple-200 bg-white px-2 py-0.5 text-xs font-semibold text-purple-900 focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2B: Electronics */}
      {form.productType === 'electronics' && (
        <div className="rounded-lg border border-blue-200 bg-white p-4 space-y-4 shadow-2xs">
          <span className="block text-xs font-bold uppercase tracking-wider text-blue-900">
            Step 2: Electronics Variants, Warranty & Box Contents
          </span>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-slate-700">
              System / OS / Spec
              <input
                value={form.electronicsConfig.osOrPlatform}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    electronicsConfig: { ...prev.electronicsConfig, osOrPlatform: e.target.value },
                  }))
                }
                placeholder="e.g. Android 15 / Windows 11"
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Warranty Type
              <select
                value={form.electronicsConfig.warrantyType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    electronicsConfig: { ...prev.electronicsConfig, warrantyType: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="brand">Official Brand Warranty</option>
                <option value="seller">Seller Warranty</option>
                <option value="no_warranty">No Warranty</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Warranty Duration
              <input
                disabled={form.electronicsConfig.warrantyType === 'no_warranty'}
                value={
                  form.electronicsConfig.warrantyType === 'no_warranty'
                    ? 'N/A'
                    : form.electronicsConfig.warrantyDuration
                }
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    electronicsConfig: {
                      ...prev.electronicsConfig,
                      warrantyDuration: e.target.value,
                    },
                  }))
                }
                placeholder="e.g. 1 Year / 6 Months"
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-100 pt-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                RAM / Storage / Edition Options
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  value={newSystemOption}
                  onChange={(e) => setNewSystemOption(e.target.value)}
                  onKeyDown={(e) =>
                    handleKeyDown(e, () => {
                      if (
                        newSystemOption.trim() &&
                        !systemOptions.includes(newSystemOption.trim())
                      ) {
                        setSystemOptions([...systemOptions, newSystemOption.trim()]);
                        setNewSystemOption('');
                      }
                    })
                  }
                  placeholder="e.g. 8GB/256GB, Pro Edition"
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (
                      newSystemOption.trim() &&
                      !systemOptions.includes(newSystemOption.trim())
                    ) {
                      setSystemOptions([...systemOptions, newSystemOption.trim()]);
                      setNewSystemOption('');
                    }
                  }}
                  className="shrink-0 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Add
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {systemOptions.map((opt) => (
                  <span
                    key={opt}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-medium text-blue-900"
                  >
                    {opt}
                    <button
                      type="button"
                      onClick={() => setSystemOptions(systemOptions.filter((o) => o !== opt))}
                      className="ml-1 text-blue-600 hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <PackagePlus size={14} className="text-slate-500" /> In-the-Box Accessories
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  value={newBoxItem}
                  onChange={(e) => setNewBoxItem(e.target.value)}
                  onKeyDown={(e) =>
                    handleKeyDown(e, () => {
                      if (newBoxItem.trim()) {
                        setForm((prev) => ({
                          ...prev,
                          electronicsConfig: {
                            ...prev.electronicsConfig,
                            inTheBoxItems: [
                              ...prev.electronicsConfig.inTheBoxItems,
                              newBoxItem.trim(),
                            ],
                          },
                        }));
                        setNewBoxItem('');
                      }
                    })
                  }
                  placeholder="e.g. Type-C Cable, User Manual"
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newBoxItem.trim()) {
                      setForm((prev) => ({
                        ...prev,
                        electronicsConfig: {
                          ...prev.electronicsConfig,
                          inTheBoxItems: [
                            ...prev.electronicsConfig.inTheBoxItems,
                            newBoxItem.trim(),
                          ],
                        },
                      }));
                      setNewBoxItem('');
                    }
                  }}
                  className="shrink-0 rounded-lg bg-slate-800 px-3.5 text-xs font-semibold text-white hover:bg-slate-900"
                >
                  + Item
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.electronicsConfig.inTheBoxItems.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          electronicsConfig: {
                            ...prev.electronicsConfig,
                            inTheBoxItems: prev.electronicsConfig.inTheBoxItems.filter(
                              (_, i) => i !== idx
                            ),
                          },
                        }))
                      }
                      className="ml-1 text-slate-500 hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grocery Meta */}
      {form.productType === 'grocery' && (
        <div className="rounded-lg border border-emerald-200 bg-white p-4 grid gap-3 sm:grid-cols-3 shadow-2xs">
          <label className="text-xs font-semibold text-slate-700">
            Expiry / Best Before Date
            <input
              type="date"
              value={form.groceryMeta.expiryDate}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  groceryMeta: { ...prev.groceryMeta, expiryDate: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Storage Condition
            <select
              value={form.groceryMeta.storageType}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  groceryMeta: { ...prev.groceryMeta, storageType: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="room_temp">Room Temperature</option>
              <option value="refrigerated">Refrigerated (2°C - 8°C)</option>
              <option value="frozen">Frozen (-18°C)</option>
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-4 pb-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.groceryMeta.isOrganic}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    groceryMeta: { ...prev.groceryMeta, isOrganic: e.target.checked },
                  }))
                }
                className="rounded text-emerald-600"
              />
              Certified Organic
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.weightBased}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    weightBased: e.target.checked,
                    unit: e.target.checked ? 'kg' : 'piece',
                    quantityStep: e.target.checked ? 0.001 : 1,
                  }))
                }
                className="rounded text-emerald-600"
              />
              Sold by Weight (kg)
            </label>
          </div>
        </div>
      )}

      {/* Generate & Bulk Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateSelectedVariants}
            disabled={availableColors.length === 0}
            className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={14} />
            {selectedColors.length > 0
              ? `Generate Selected Colors (${selectedColors.length})`
              : `Generate All Colors (${availableColors.length})`}
          </button>

          {(form.colorVariants || []).length > 0 && (
            <button
              type="button"
              onClick={fillMissingSkus}
              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Sparkles size={13} className="text-indigo-600" /> Auto-Fill SKUs
            </button>
          )}
        </div>

        {(form.colorVariants || []).length > 0 && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step={form.weightBased ? '0.001' : '1'}
              value={bulkStock}
              onChange={(e) => setBulkStock(e.target.value)}
              placeholder="All stock..."
              className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={applyBulkStock}
              disabled={bulkStock === ''}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-40"
            >
              Set Stock
            </button>
          </div>
        )}
      </div>



      {/* Grouped Color Rows & Nested Size Child Rows */}
      {groupedByColor.length === 0 ? (
        <div className="rounded-lg border border-dashed border-indigo-200 bg-white/60 py-8 text-center">
          <p className="text-xs font-medium text-slate-500">
            এখনো কোনো ভ্যারিয়েন্ট তৈরি হয়নি। কালার মার্ক করে সাইজ সিলেক্ট করুন এবং{' '}
            <span className="font-bold text-orange-600">"Generate"</span> বাটনে ক্লিক করুন।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByColor.map((group) => {
            const isExpanded = expandedColors[group.color] !== false;
            const groupStock = group.children.reduce(
              (acc, item) => acc + (Number(item.stock) || 0),
              0
            );
            const prices = group.children
              .map((item) => Number(item.price))
              .filter((p) => !Number.isNaN(p));
            const minPrice = prices.length ? Math.min(...prices) : 0;
            const maxPrice = prices.length ? Math.max(...prices) : 0;

            return (
              <div
                key={group.color}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
              >
                {/* Parent Color Row + Color Photo Uploader */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/90 px-4 py-3 border-b border-slate-200/70">
                  <div
                    onClick={() => toggleColorExpand(group.color)}
                    className="flex cursor-pointer items-center gap-2.5 select-none"
                  >
                    <span className="text-slate-500">
                      {isExpanded ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </span>
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-slate-300 shadow-2xs"
                      style={{ backgroundColor: group.colorCode }}
                    />
                    <span className="text-sm font-bold text-slate-900">
                      {group.color}
                    </span>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                      {group.children.length}{' '}
                      {form.productType === 'electronics' ? 'Specs' : 'Sizes'}
                    </span>
                  </div>

                  {/* Color Photos + Price Range + Stock + Upload Button */}
                  <div className="flex flex-wrap items-center gap-3">
                    {group.images?.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {group.images.map((img, i) => (
                          <div
                            key={`${img}-${i}`}
                            className="group relative h-8 w-8 rounded border border-slate-300 overflow-hidden bg-white"
                          >
                            <img
                              src={img}
                              alt={`${group.color} photo ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveColorPhoto(group.color, i)}
                              title="Remove photo"
                              className="absolute inset-0 flex items-center justify-center bg-black/55 text-white opacity-0 transition group-hover:opacity-100"
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="cursor-pointer rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 shadow-2xs transition hover:bg-indigo-50">
                      <ImagePlus className="mr-1 inline" size={12} />
                      {group.images?.length > 0 ? 'Add Photos' : 'Upload Photos'}
                      <input
                        hidden
                        multiple
                        accept="image/*"
                        type="file"
                        onChange={(e) => {
                          handleUploadColorPhotos(group.color, e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    <div className="flex items-center gap-3 text-xs border-l border-slate-200 pl-3">
                      <span className="font-semibold text-orange-700">
                        {minPrice === maxPrice
                          ? `৳${minPrice}`
                          : `৳${minPrice} - ৳${maxPrice}`}
                      </span>
                      <span className="text-slate-600">
                        Stock: <strong className="text-emerald-700">{groupStock}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Child Size Rows */}
                {isExpanded && (
                  <div className="divide-y divide-slate-100 bg-white">
                    {group.children.map((variant) => {
                      const isOutOfStock = Number(variant.stock) <= 0;
                      const currentAttr =
                        form.productType === 'electronics'
                          ? variant.systemOption || variant.size
                          : variant.size;

                      return (
                        <div
                          key={variant.id}
                          className={`px-3 py-2.5 pl-5 sm:pl-8 transition ${
                            isOutOfStock ? 'bg-amber-50/20' : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="grid gap-2.5 sm:grid-cols-[130px_1.2fr_110px_100px_36px] items-center">
                            <div className="flex items-center gap-1.5">
                              <CornerDownRight
                                size={14}
                                className="shrink-0 text-indigo-400"
                              />
                              <input
                                placeholder={
                                  form.productType === 'electronics'
                                    ? 'Spec'
                                    : 'Size'
                                }
                                value={currentAttr || ''}
                                onChange={(e) =>
                                  updateVariant(
                                    variant.id,
                                    form.productType === 'electronics'
                                      ? { systemOption: e.target.value }
                                      : { size: e.target.value }
                                  )
                                }
                                className="w-full rounded-lg border border-indigo-200 bg-indigo-50/40 px-2.5 py-1.5 text-xs font-bold text-indigo-950 focus:border-indigo-500 focus:outline-none"
                              />
                            </div>

                            <div className="relative flex items-center">
                              <input
                                placeholder="SKU Code"
                                value={variant.sku || ''}
                                onChange={(e) =>
                                  updateVariant(variant.id, { sku: e.target.value })
                                }
                                className="w-full rounded-lg border border-slate-300 pl-2.5 pr-7 py-1.5 text-xs font-mono uppercase focus:border-indigo-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                title="Generate SKU"
                                onClick={() =>
                                  updateVariant(variant.id, {
                                    sku: generateSmartSku(variant.color, currentAttr),
                                  })
                                }
                                className="absolute right-1.5 text-slate-400 hover:text-indigo-600"
                              >
                                <Sparkles size={13} />
                              </button>
                            </div>

                            <div className="relative flex items-center">
                              <span className="pointer-events-none absolute left-2.5 text-xs font-bold text-orange-500">
                                ৳
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={variant.price ?? ''}
                                onChange={(e) =>
                                  updateVariant(variant.id, { price: e.target.value })
                                }
                                placeholder="Price"
                                className="w-full rounded-lg border border-orange-200 bg-orange-50/50 pl-6 pr-2 py-1.5 text-xs font-bold text-orange-800 focus:border-orange-500 focus:outline-none"
                              />
                            </div>

                            <input
                              type="number"
                              min="0"
                              step={form.weightBased ? '0.001' : '1'}
                              value={variant.stock}
                              onChange={(e) =>
                                updateVariant(variant.id, { stock: e.target.value })
                              }
                              placeholder="Stock"
                              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none ${
                                isOutOfStock
                                  ? 'border-red-300 bg-red-50 text-red-700'
                                  : 'border-slate-300 text-slate-800 focus:border-indigo-500'
                              }`}
                            />

                            <button
                              type="button"
                              onClick={() => removeVariant(variant.id)}
                              title="Remove size variant"
                              className="flex justify-end p-1 text-slate-400 transition hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

    </section>
  );
}