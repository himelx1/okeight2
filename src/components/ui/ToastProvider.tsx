import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'danger' | 'neutral';
}

export interface ToastOptions {
  kind?: ToastKind;
  durationMs?: number;
  action?: ToastAction;
  cancelLabel?: string;
  onCancel?: () => void;
  key?: string;
}

interface ToastItem {
  id: number;
  key?: string;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
  cancelLabel?: string;
  onCancel?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, kindOrOptions?: ToastKind | ToastOptions) => number;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextToastId = 1;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());

  const clearTimer = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: number) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const showToast = useCallback(
    (message: string, kindOrOptions: ToastKind | ToastOptions = 'info'): number => {
      const opts: ToastOptions =
        typeof kindOrOptions === 'string' ? { kind: kindOrOptions } : kindOrOptions;
      const kind: ToastKind = opts.kind ?? 'info';
      const durationMs =
        opts.durationMs !== undefined ? opts.durationMs : opts.action ? 6000 : 3600;
      const id = nextToastId++;

      setToasts((prev) => {
        const filtered = opts.key ? prev.filter((t) => t.key !== opts.key) : prev;
        return [
          ...filtered.slice(-2),
          {
            id,
            key: opts.key,
            kind,
            message,
            action: opts.action,
            cancelLabel: opts.cancelLabel,
            onCancel: opts.onCancel,
          },
        ];
      });

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast],
  );

  const renderIcon = (kind: ToastKind) => {
    switch (kind) {
      case 'success':
        return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />;
      default:
        return <Info className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        style={{
          paddingBottom: 'max(var(--toast-bottom, 5.25rem), calc(var(--toast-bottom, 4.5rem) + env(safe-area-inset-bottom)))',
        }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 px-4 transition-[padding] duration-150"
      >
        {toasts.map((toast) => {
          const hasControls = Boolean(toast.action || toast.cancelLabel);
          return (
            <div
              key={toast.id}
              role={toast.kind === 'error' || toast.action ? 'alert' : 'status'}
              className={`toast-enter pointer-events-auto flex w-full max-w-sm flex-col gap-2.5 rounded-2xl border bg-[#101018]/96 px-4 py-3 text-sm text-[#FFFFFF] shadow-[0_16px_40px_rgba(0,0,0,0.72)] backdrop-blur-xl ${
                toast.kind === 'error'
                  ? 'border-red-500/40'
                  : toast.kind === 'warning'
                    ? 'border-amber-400/35'
                    : toast.kind === 'success'
                      ? 'border-[#34D399]/35'
                      : 'border-[rgba(255,255,255,0.22)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="pt-0.5">{renderIcon(toast.kind)}</div>
                <span className="min-w-0 flex-1 text-xs font-medium leading-snug text-white">
                  {toast.message}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    toast.onCancel?.();
                    dismissToast(toast.id);
                  }}
                  aria-label="Dismiss"
                  className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-white/10 hover:text-[#FFFFFF]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {hasControls && (
                <div className="flex items-center justify-end gap-2">
                  {toast.cancelLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.onCancel?.();
                        dismissToast(toast.id);
                      }}
                      className="min-h-[32px] shrink-0 rounded-full border border-white/18 bg-black/70 px-3.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 whitespace-nowrap"
                    >
                      {toast.cancelLabel}
                    </button>
                  )}
                  {toast.action && (
                    <button
                      type="button"
                      onClick={() => {
                        const fn = toast.action!.onClick;
                        dismissToast(toast.id);
                        fn();
                      }}
                      className={`min-h-[32px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                        toast.action.variant === 'danger'
                          ? 'bg-red-500 text-white hover:bg-red-600'
                          : toast.action.variant === 'neutral'
                            ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                            : 'accent-btn'
                      }`}
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
