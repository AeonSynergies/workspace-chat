import { Component, type ErrorInfo } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import type { ErrorBoundaryProps } from "@/types";

type ErrorBoundaryState = { error: Error | null };

// React error boundaries must be classes (no hook equivalent exists yet).
// Wrap a screen/overlay with this to keep one broken subtree from taking
// down the whole app shell — pass `fallback` to override the default UI.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;

    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-error/10 text-error">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="text-[14px] font-semibold text-text-1">Something went wrong</div>
          <p className="mt-1 text-[12px] text-text-3">
            This section hit an unexpected error. You can try again without reloading the page.
          </p>
          <button
            onClick={this.reset}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary text-white px-3 py-1.5 text-[12px] font-medium hover:bg-primary/90"
          >
            <RotateCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      </div>
    );
  }
}
