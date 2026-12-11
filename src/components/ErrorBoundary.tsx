import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'An unexpected error interrupted this page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          readable =
            'The daily database quota has been reached. Quota resets at midnight Pacific time.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'Access to this archive record was declined by database security rules. Please verify your configuration or try again.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unlisted.Past ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FCFCFB] text-[#141413] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full border border-[#E5E2DC] bg-white p-8 md:p-10">
            <p className="text-xs tracking-[0.14em] uppercase text-[#7C1D24] font-medium mb-3">
              Archive Notice
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-medium text-[#141413] mb-4">
              Unable to load this dispatch
            </h1>
            <p className="text-sm text-[#5C5A56] leading-relaxed mb-8">{this.state.message}</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.hash = '#/';
                  window.location.reload();
                }}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#7C1D24] hover:bg-[#5E151B] transition-colors cursor-pointer"
              >
                Return to Archive
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
