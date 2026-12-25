import React from 'react';

export interface PillOption<T extends string = string> {
  value: T;
  label: string;
}

interface SegmentedPillsProps<T extends string = string> {
  options: PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
}

export function SegmentedPills<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
}: SegmentedPillsProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#000000] p-1 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D5BFF] ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'accent-btn'
                : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#FFFFFF]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
