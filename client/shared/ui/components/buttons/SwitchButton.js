import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';

const SIZE_STYLES = {
  sm: {
    track: 'h-4 w-7',
    thumb: 'h-3 w-3',
    thumbOffset: 'top-0.5 left-0.5',
    translate: 'peer-checked:translate-x-3',
  },
  md: {
    track: 'h-5 w-9',
    thumb: 'h-4 w-4',
    thumbOffset: 'top-0.5 left-0.5',
    translate: 'peer-checked:translate-x-4',
  },
  lg: {
    track: 'h-6 w-11',
    thumb: 'h-5 w-5',
    thumbOffset: 'top-0.5 left-0.5',
    translate: 'peer-checked:translate-x-5',
  },
};

export function SwitchButton({
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  loading = false,
  ariaLabel,
  label,
  title,
  size = 'md',
  color = 'indigo',
  className = '',
  id,
  name,
  value,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const isControlled = typeof checked === 'boolean';
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const isChecked = isControlled ? checked : internalChecked;
  const selectedSize = SIZE_STYLES[size] || SIZE_STYLES.md;
  const activeColor = color === 'green'
    ? 'peer-checked:bg-emerald-600'
    : color === 'red'
      ? 'peer-checked:bg-red-600'
      : 'peer-checked:bg-indigo-600';

  const handleChange = (event) => {
    if (!isControlled) setInternalChecked(event.target.checked);
    onChange?.(event.target.checked, event);
  };

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
        </label>
      )}
      <label
        htmlFor={inputId}
        title={title || (typeof label === 'string' ? label : 'Toggle switch')}
        className={`relative inline-flex shrink-0 items-center ${disabled || loading ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
      >
        <input
          id={inputId}
          name={name}
          value={value}
          type="checkbox"
          checked={isChecked}
          disabled={disabled || loading}
          onChange={handleChange}
          aria-label={ariaLabel || (typeof label === 'string' ? label : 'Toggle switch')}
          role="switch"
          aria-checked={isChecked}
          className="peer sr-only"
        />
        <span
          className={`${selectedSize.track} rounded-full bg-slate-300 transition-colors ${activeColor} peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/30 peer-disabled:cursor-not-allowed dark:bg-slate-700`}
        />
        <span
          className={`absolute ${selectedSize.thumbOffset} ${selectedSize.thumb} flex items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm transition-transform ${selectedSize.translate}`}
        >
          {loading ? (
            <Loader2
              aria-hidden="true"
              className="h-[60%] w-[60%] animate-spin"
            />
          ) : isChecked && (
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="h-2 w-2 text-indigo-600 h-[70%] w-[70%]"
            >
              <path
                d="M2.25 6.25 4.75 8.75 9.75 3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      </label>
    </span>
  );
}

export default SwitchButton;
