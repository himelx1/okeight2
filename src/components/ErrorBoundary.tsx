import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('[OkEight] Uncaught UI error:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#000000] px-4 text-[#FFFFFF]">
          <div className="w-full max-w-sm rounded-2xl border border-[rgba(255,255,255,0.2)] bg-[#08080C] p-6 text-center">
            <h1 className="text-lg font-bold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              Reload the page to restore OkEight.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="accent-btn mt-5 min-h-[44px] w-full rounded-full px-5 text-sm font-bold"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
