import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally omit raw error/stack output from browser console and UI.
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-near-black-violet text-comic-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-deep-purple border-4 border-ink-black p-8 comic-shadow-lime flex flex-col gap-4">
            <span className="self-start font-label text-label-sm uppercase bg-acid-lime text-ink-black px-2.5 py-1 border-2 border-ink-black">
              DISPLAY RECOVERY
            </span>
            <h1 className="font-display text-headline-md uppercase">
              SOMETHING WENT OFF-SCRIPT.
            </h1>
            <p className="font-body text-body-md text-violet-tint">
              We hit an unexpected rendering issue. Reload the page to restore the RYMAE experience.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start px-5 py-2.5 bg-acid-lime text-ink-black border-4 border-ink-black font-label text-label-lg uppercase cursor-pointer"
            >
              RELOAD PAGE ↻
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
