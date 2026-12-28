import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
  accentColor?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[PlayBrainscape:${this.props.scope ?? "App"}]`, error, info.componentStack);
  }

  private handleRetry = () => {
    this.props.onReset?.();
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const accent = this.props.accentColor ?? "#16161A";

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-xl rounded-2xl border-2 border-[#16161A] bg-[#EAE4D7] p-6 text-[#16161A]"
      >
        <div className="mb-2 flex items-center gap-2">
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          />
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#16161A]/70">
            {this.props.scope ?? "PlayBrainscape"} · Recovery Mode
          </span>
        </div>

        <h2 className="font-serif text-2xl font-bold">Something interrupted this view</h2>
        <p className="mt-2 text-sm text-[#16161A]/80">
          Your local progress in <code className="font-mono">LocalStorage</code> is safe. You can
          reload this section or return to the Hub.
        </p>
        <p className="mt-2 rounded-lg border border-[#16161A]/15 bg-[#F6F3EC] px-3 py-2 font-mono text-xs text-[#16161A]/75">
          {this.state.message}
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={this.handleRetry}
            className="rounded-lg border border-[#16161A] bg-[#16161A] px-4 py-2 text-sm font-semibold text-[#F6F3EC] hover:opacity-90"
          >
            Try Again
          </button>
          <a
            href="/"
            className="rounded-lg border border-[#16161A]/30 bg-[#F6F3EC] px-4 py-2 text-sm font-semibold text-[#16161A] hover:bg-[#16161A]/5"
          >
            Back to Hub
          </a>
        </div>
      </div>
    );
  }
}
