import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  title?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="w-full min-h-[300px] flex items-center justify-center p-6 my-6">
          <div className="w-full max-w-lg bg-surface-panel/90 backdrop-blur-xl border border-rose-500/30 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden text-center">
            {/* Background ambient red glow */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Warning Icon */}
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto mb-6 text-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.2)]">
              <iconify-icon icon="solar:danger-triangle-bold-duotone" width="36"></iconify-icon>
            </div>

            <h3 className="text-sm font-mono font-black tracking-[0.25em] text-content-main uppercase mb-2">
              {this.props.title || 'Telemetry Link Interrupted'}
            </h3>
            
            <p className="text-xs font-sans text-content-dim mb-4 leading-relaxed">
              A temporary decoherence event was detected in this view. The rest of the platform remains online.
            </p>

            {this.state.error && (
              <div className="bg-surface-base/80 border border-rose-500/20 rounded-xl p-3 mb-6 text-left overflow-hidden">
                <div className="text-[9px] font-mono text-rose-400 font-bold uppercase tracking-widest mb-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  Diagnostic Exception
                </div>
                <div className="text-[10px] font-mono text-content-main truncate">
                  {this.state.error.toString()}
                </div>
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="px-6 py-3 rounded-full bg-rose-500/10 border border-rose-500/40 text-rose-500 hover:bg-rose-500 hover:text-white font-mono text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-lg hover:shadow-rose-500/25 active:scale-95 cursor-pointer"
            >
              Re-Establish Telemetry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
