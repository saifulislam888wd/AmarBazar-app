import React, { useState } from 'react';
import {
  Tag,
  Percent,
  Receipt,
  Calculator,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';

const UNIT_OPTIONS = [
  ['piece', 'Per Piece'],
  ['pack', 'Per Pack'],
  ['gram', 'Per Gram'],
  ['kg', 'Per Kilogram'],
  ['mg', 'Per Milligram'],
  ['litre', 'Per Litre'],
  ['ml', 'Per Millilitre'],
  ['box', 'Per Box'],
  ['carton', 'Per Carton'],
  ['dozen', 'Per Dozen'],
  ['pair', 'Per Pair'],
  ['set', 'Per Set'],
  ['bottle', 'Per Bottle'],
  ['packet', 'Per Packet'],
  ['jar', 'Per Jar'],
  ['custom', 'Custom Unit'],
];

const UNIT_CONFIG = {
  piece: { weightBased: false, quantityStep: 1 },
  pack: { weightBased: false, quantityStep: 1 },
  gram: { weightBased: true, quantityStep: 1 },
  kg: { weightBased: true, quantityStep: 0.001 },
  mg: { weightBased: true, quantityStep: 1 },
  litre: { weightBased: true, quantityStep: 0.1 },
  ml: { weightBased: true, quantityStep: 1 },
  box: { weightBased: false, quantityStep: 1 },
  carton: { weightBased: false, quantityStep: 1 },
  dozen: { weightBased: false, quantityStep: 1 },
  pair: { weightBased: false, quantityStep: 1 },
  set: { weightBased: false, quantityStep: 1 },
  bottle: { weightBased: false, quantityStep: 1 },
  packet: { weightBased: false, quantityStep: 1 },
  jar: { weightBased: false, quantityStep: 1 },
  custom: { weightBased: false, quantityStep: 1 },
};

const DEFAULTS = {
  pricingUnitAmount: '1',
  unit: 'piece',
  customUnit: '',

  costPrice: '',
  averageCost: '',
  profitValue: '',
  profitType: 'percentage',

  sellingPrice: '',
  compareAtPrice: '',
  mrpPrice: '',
  discountPercentage: '',
  discountAmount: '',
  discountType: 'percentage',

  taxPercentage: '',
  taxType: 'percentage',
  taxInclusive: false,
  taxClass: 'standard',

  mapPrice: '',
  currency: 'BDT',
};

const CURRENCY_SYMBOLS = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
};

const money = (value, decimals = 2) =>
  Number(value || 0).toLocaleString('en-BD', {
    minimumFractionDigits: Number(decimals),
    maximumFractionDigits: Number(decimals),
  });

// Combined Unit Quantity / Size + Price For (Unit)
const CombinedUnitField = ({
  amountValue,
  onAmountChange,
  unitValue,
  onUnitChange,
  unitOptions,
  required = false,
}) => (
  <div className="flex flex-col">
    <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
      <span>
        Unit Quantity / Size & Price For {required && <span className="text-rose-500">*</span>}
      </span>
    </label>

    <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 hover:border-slate-300">
      <input
        type="text"
        value={amountValue ?? ''}
        onChange={(e) => onAmountChange(e.target.value)}
        placeholder="e.g. 1, 500, 100"
        required={required}
        className="w-1/2 min-w-0 bg-transparent px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
      />

      <div className="w-px bg-slate-200" />

      <select
        value={unitValue ?? 'piece'}
        onChange={(e) => onUnitChange(e.target.value)}
        aria-label="Price For (Unit)"
        className="w-1/2 min-w-0 cursor-pointer bg-slate-100/70 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition hover:bg-slate-100"
      >
        {unitOptions.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </div>
  </div>
);

// Combined Profit Value + Profit Calculation Type
const CombinedProfitField = ({
  profitValue,
  onProfitValueChange,
  profitType,
  onProfitTypeChange,
  currencySymbol,
}) => (
  <div className="flex flex-col">
    <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
      <span>Profit & Calculation</span>
    </label>

    <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 hover:border-slate-300">
      <div className="relative flex w-7/12 min-w-0 items-center">
        <input
          type="number"
          value={profitValue ?? ''}
          onChange={(e) => onProfitValueChange(e.target.value)}
          placeholder="0.00"
          min="017" 
          step="0.01"
          className="w-full min-w-0 bg-transparent py-2.5 pl-3.5 pr-8 text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
        />
    
      </div>

      <div className="w-px bg-slate-200" />

      <select
        value={profitType ?? 'percentage'}
        onChange={(e) => onProfitTypeChange(e.target.value)}
        aria-label="Profit Calculation"
        className="w-5/12 min-w-0 cursor-pointer bg-slate-100/70 px-2.5 py-2.5 text-xs font-semibold text-slate-700 outline-none transition hover:bg-slate-100"
      >
        <option value="percentage">%</option>
        <option value="fixed">{currencySymbol}</option>
      </select>
    </div>
  </div>
);

const Field = ({
  label,
  value,
  onChange,
  type = 'number',
  placeholder = '',
  min,
  max,
  step = '0.01',
  required = false,
  disabled = false,
  prefix,
  suffix,
  hint,
}) => (
  <div className="flex flex-col">
    <label className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
      <span>
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
    </label>
    <div className="relative flex items-center">
      {prefix && (
        <span className="pointer-events-none absolute left-3 text-sm font-medium text-slate-400">
          {prefix}
        </span>
      )}
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        required={required}
        disabled={disabled}
        className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
          prefix ? 'pl-8' : 'pl-3.5'
        } ${suffix ? 'pr-9' : 'pr-3.5'}`}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 text-xs font-semibold text-slate-400">
          {suffix}
        </span>
      )}
    </div>
    {hint && <span className="mt-1 text-[11px] text-slate-400">{hint}</span>}
  </div>
);

const SelectField = ({ label, value, onChange, options }) => (
  <div className="flex flex-col">
    <label className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
      {label}
    </label>
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
    >
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  </div>
);

const Toggle = ({ checked, onChange, label, description }) => (
  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition hover:bg-slate-100/70">
    <div>
      <span className="block text-sm font-semibold text-slate-800">{label}</span>
      {description && <span className="block text-xs text-slate-500">{description}</span>}
    </div>
    <div className="relative inline-flex items-center">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <div className="h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all peer-checked:bg-indigo-600 peer-checked:after:translate-x-full"></div>
    </div>
  </label>
);

const Section = ({ icon: Icon, badge, title, description, children, defaultOpen = true }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="flex cursor-pointer items-center justify-between border-b border-slate-100 bg-white px-5 py-4 transition hover:bg-slate-50/70"
      >
        <div className="flex items-center gap-3.5">
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              {badge && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {badge}
                </span>
              )}
              <h3 className="text-base font-bold text-slate-800">{title}</h3>
            </div>
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
        </div>
        <button
          type="button"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </button>
      </div>

      {isOpen && <div className="p-5">{children}</div>}
    </section>
  );
};

export default function ProductPricingSection({ form, setForm, pricing }) {
  const data = { ...DEFAULTS, ...form };
  const currencySymbol = CURRENCY_SYMBOLS[data.currency] || data.currency;

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateUnit = (unit) => {
    setForm((prev) => ({
      ...prev,
      unit,
      ...UNIT_CONFIG[unit],
    }));
  };

  const priceFor = data.unit === 'custom' ? data.customUnit || 'unit' : data.unit;
  const unitLabel = `${data.pricingUnitAmount || '1'} ${priceFor}`;
  const moneyValue = (value) => `${currencySymbol} ${money(value, 2)}`;

  return (
    <section className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN */}
        <div className="space-y-5 lg:col-span-8">
          {/* 01. Base Pricing */}
          <Section
            icon={Tag}
            badge="01"
            title="Base Pricing & Profit"
            description="মূল ক্রয়মূল্য, বিক্রয়মূল্য, লাভ এবং ইউনিট নির্ধারণ।"
          >
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <div className="sm:col-span-2">
                <CombinedUnitField
                  amountValue={data.pricingUnitAmount}
                  onAmountChange={(v) => update('pricingUnitAmount', v)}
                  unitValue={data.unit}
                  onUnitChange={updateUnit}
                  unitOptions={UNIT_OPTIONS}
                  required
                />
              </div>

              {data.unit === 'custom' ? (
                <Field
                  label="Custom Unit Name"
                  type="text"
                  value={data.customUnit}
                  onChange={(v) => update('customUnit', v)}
                  placeholder="e.g. Bundle"
                  required
                />
              ) : (
                <SelectField
                  label="Currency"
                  value={data.currency}
                  onChange={(v) => update('currency', v)}
                  options={[
                    ['BDT', 'BDT (৳) - Taka'],
                    ['USD', 'USD ($) - Dollar'],
                    ['EUR', 'EUR (€) - Euro'],
                  ]}
                />
              )}

              <Field
                label="Cost Price"
                prefix={currencySymbol}
                value={data.costPrice}
                onChange={(v) => update('costPrice', v)}
                min="0"
                required
              />

              <Field
                label="Average Cost Price"
                prefix={currencySymbol}
                value={data.averageCost}
                onChange={(v) => update('averageCost', v)}
                min="0"
              />

              <Field
                label="Regular Selling Price"
                prefix={currencySymbol}
                value={data.sellingPrice}
                onChange={(v) => update('sellingPrice', v)}
                min="0"
              />

              <div className="sm:col-span-2">
                <CombinedProfitField
                  profitValue={data.profitValue}
                  onProfitValueChange={(v) => update('profitValue', v)}
                  profitType={data.profitType}
                  onProfitTypeChange={(v) => update('profitType', v)}
                  currencySymbol={currencySymbol}
                />
              </div>

              <Field
                label="Compare At Price"
                prefix={currencySymbol}
                value={data.compareAtPrice}
                onChange={(v) => update('compareAtPrice', v)}
                min="0"
                hint="Strikethrough price"
              />

              <Field
                label="MRP Price"
                prefix={currencySymbol}
                value={data.mrpPrice}
                onChange={(v) => update('mrpPrice', v)}
                min="0"
              />

              <Field
                label="Min Advertised Price (MAP)"
                prefix={currencySymbol}
                value={data.mapPrice}
                onChange={(v) => update('mapPrice', v)}
                min="0"
              />
            </div>
          </Section>

          {/* 02. Discount Management */}
          <Section
            icon={Percent}
            badge="02"
            title="Discount Management"
            description="শতকরা অথবা নির্দিষ্ট টাকার ডিসকাউন্ট নির্ধারণ করুন।"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col">
                <label className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Discount Percentage
                </label>
                <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 hover:border-slate-300">
                  <input
                    type="number"
                    value={data.discountType === 'fixed' ? data.discountAmount : data.discountPercentage}
                    onChange={(e) => update(
                      data.discountType === 'fixed' ? 'discountAmount' : 'discountPercentage',
                      e.target.value
                    )}
                    min="0"
                    max={data.discountType === 'percentage' ? '100' : undefined}
                    step="0.01"
                    placeholder={data.discountType === 'fixed' ? '0.00' : '0'}
                    className="w-full min-w-0 bg-transparent px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                  />
                  <select
                    value={data.discountType}
                    onChange={(e) => update('discountType', e.target.value)}
                    aria-label="Discount Type"
                    className="shrink-0 cursor-pointer border-l border-slate-200 bg-slate-100/70 px-2.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition hover:bg-slate-100"
                  >
                    <option value="percentage">%</option>
                    <option value="fixed">{currencySymbol}</option>
                  </select>
                </div>
              </div>
            </div>
          </Section>

          {/* 03. VAT & Tax */}
          <Section
            icon={Receipt}
            badge="03"
            title="VAT & Tax Configuration"
            description="পণ্যের কর এবং চেকআউট মূল্য নিয়ন্ত্রণ।"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField
                label="Tax Class"
                value={data.taxClass}
                onChange={(v) => update('taxClass', v)}
                options={[
                  ['standard', 'Standard Rate'],
                  ['reduced', 'Reduced Rate'],
                  ['zero', 'Zero Rated'],
                  ['exempt', 'Tax Exempt'],
                ]}
              />

              <SelectField
                label="Tax Type"
                value={data.taxType}
                onChange={(v) => update('taxType', v)}
                options={[
                  ['percentage', 'Percentage (%)'],
                  ['fixed', `Fixed Amount (${currencySymbol})`],
                ]}
              />

              <Field
                label="VAT / Tax Rate"
                prefix={data.taxType === 'fixed' ? currencySymbol : undefined}
                suffix={data.taxType === 'percentage' ? '%' : undefined}
                value={data.taxPercentage}
                onChange={(v) => update('taxPercentage', v)}
                min="0"
                max="100"
              />
            </div>

            <div className="mt-4">
              <Toggle
                checked={data.taxInclusive}
                onChange={(val) => update('taxInclusive', val)}
                label="Tax Inclusive Pricing"
                description="Selling price already includes VAT / Tax"
              />
            </div>
          </Section>

        </div>

        {/* RIGHT COLUMN: STICKY LIVE PRICING SUMMARY */}
        <div className="lg:sticky lg:top-6 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Calculator className="h-5 w-5 text-indigo-400" />
                <h3 className="text-base font-bold">Live Pricing Summary</h3>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Calculated overview per <span className="font-semibold text-white">{unitLabel}</span>
              </p>
            </div>

            <div className="space-y-3.5 p-5">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Market / Regular Price</p>
                  <p className="text-[11px] text-slate-400">Before discounts</p>
                </div>
                <p className="text-base font-bold text-slate-700">
                  {moneyValue(pricing?.marketPrice)}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/70 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-amber-800">Net Selling Price</p>
                  <p className="text-[11px] text-amber-600/80">After discount applied</p>
                </div>
                <p className="text-lg font-extrabold text-amber-700">
                  {moneyValue(pricing?.finalPrice)}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Checkout Price
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {data.taxInclusive ? 'VAT Incl.' : '+ VAT'}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-emerald-700">
                  {moneyValue(pricing?.priceWithTax)}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Base Unit:</span>
                  <span className="font-semibold text-slate-800">{unitLabel}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Profit Mode:</span>
                  <span className="font-semibold text-slate-800">
                    {data.profitType === 'fixed' ? `Fixed (${currencySymbol})` : 'Percentage (%)'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax Mode:</span>
                  <span className="font-semibold text-slate-800">
                    {data.taxInclusive ? 'VAT Inclusive' : 'VAT Exclusive'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}