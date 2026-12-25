import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-[48px] w-full items-center justify-between gap-4 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#000000] px-3.5 py-2.5 text-left transition-colors hover:border-[rgba(255,255,255,0.28)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
    >
      <div className="min-w-0">
        <span className="block text-sm font-medium text-[#FFFFFF]">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs text-[#9CA3AF]">{description}</span>
        )}
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'border-[#60A5FA]/50 bg-[#1D5BFF]'
            : 'border-[rgba(255,255,255,0.22)] bg-[#101018]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-[#FFFFFF] transition-transform duration-200 ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
};
