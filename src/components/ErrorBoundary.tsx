import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed?.error) readable = String(parsed.error);
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F8F5] text-[#1A261E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE4D8] rounded-2xl p-6 space-y-4 shadow-xs">
            <h2 className="text-lg font-bold text-[#1A261E]">Something went wrong</h2>
            <p className="text-sm text-[#526056] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B5E3A] text-white text-sm font-medium hover:bg-[#14482C] transition-colors"
            >
              Return to FarmVoice
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
