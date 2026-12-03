import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface SectionLoadFallbackProps {
  label?: string;
  timeoutMs?: number;
  onRetry: () => void;
  onBackHome?: () => void;
}

const TimedSectionFallback: React.FC<SectionLoadFallbackProps> = ({
  label = 'جاري تحميل القسم...',
  timeoutMs = 9000,
  onRetry,
  onBackHome
}) => {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    setTimedOut(false);
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [timeoutMs, label]);

  if (timedOut) {
    return (
      <div className="my-8 mx-auto max-w-md rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center space-y-4">
        <div className="mx-auto w-11 h-11 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-500">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-extrabold">استغرق تحميل القسم وقتاً أطول من المعتاد</h3>
          <p className="text-xs opacity-80 leading-relaxed">
            قد يكون الاتصال بطيئاً أو انقطع مؤقتاً أثناء جلب ملفات القسم. يمكنك إعادة المحاولة فوراً.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-current/20 text-xs font-bold opacity-85 hover:opacity-100 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>الرئيسية</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 text-center space-y-3" role="status" aria-live="polite">
      <div className="mx-auto w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-500 animate-spin" />
      <p className="text-xs font-bold opacity-75">{label}</p>
    </div>
  );
};

interface ErrorBoundaryProps {
  resetKey: string;
  onRetry: () => void;
  onBackHome?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class SectionErrorBoundaryInner extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ غير متوقع أثناء تحميل القسم.'
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="my-8 mx-auto max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-500">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-extrabold">تعذّر تحميل هذا القسم</h3>
            <p className="text-xs opacity-80 leading-relaxed">
              تأكّد من استقرار الاتصال بالإنترنت ثم أعد المحاولة.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onRetry();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>إعادة المحاولة</span>
            </button>
            {this.props.onBackHome && (
              <button
                type="button"
                onClick={this.props.onBackHome}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-current/20 text-xs font-bold opacity-85 hover:opacity-100 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>العودة للرئيسية</span>
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const SectionLoadBoundary: React.FC<{
  resetKey: string;
  loadingLabel?: string;
  timeoutMs?: number;
  onBackHome?: () => void;
  children: React.ReactNode;
}> = ({ resetKey, loadingLabel, timeoutMs = 9000, onBackHome, children }) => {
  const [retryNonce, setRetryNonce] = useState(0);

  const handleRetry = () => {
    setRetryNonce((n) => n + 1);
  };

  return (
    <SectionErrorBoundaryInner
      resetKey={`${resetKey}:${retryNonce}`}
      onRetry={handleRetry}
      onBackHome={onBackHome}
    >
      <React.Suspense
        key={`${resetKey}:${retryNonce}`}
        fallback={
          <TimedSectionFallback
            label={loadingLabel}
            timeoutMs={timeoutMs}
            onRetry={handleRetry}
            onBackHome={onBackHome}
          />
        }
      >
        {children}
      </React.Suspense>
    </SectionErrorBoundaryInner>
  );
};
