import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  dotColor?: string;
}

interface CustomSelectProps<T extends string = string> {
  id?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  disabled?: boolean;
  compact?: boolean;
}

export function CustomSelect<T extends string = string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
  compact = false,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] text-left font-medium text-[#FFFFFF] transition-colors hover:border-[rgba(255,255,255,0.34)] focus-visible:outline-2 focus-visible:outline-[#1D5BFF] disabled:opacity-50 ${
          compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[44px] px-3.5 text-sm'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.dotColor && (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selected.dotColor }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{selected?.label ?? value}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#60A5FA]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="popover-enter absolute left-0 right-0 z-50 mt-1.5 min-w-[140px] overflow-hidden rounded-xl border border-[rgba(255,255,255,0.22)] bg-[#101018] p-1 shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#1D5BFF]/20 text-[#FFFFFF]'
                      : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#FFFFFF]'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.dotColor && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: opt.dotColor }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
