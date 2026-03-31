import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    let message = "Unknown error";
    if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === "string") {
      message = error;
    } else {
      try {
        message = JSON.stringify(error);
      } catch {
        message = String(error);
      }
    }
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    let errorDetail: string;
    if (error instanceof Error) {
      errorDetail = `${error.name}: ${error.message}\n${error.stack || ""}`;
    } else {
      errorDetail = `Non-Error thrown: ${typeof error} = ${String(error)}`;
      try {
        errorDetail += `\nJSON: ${JSON.stringify(error)}`;
      } catch {}
    }
    console.error("ErrorBoundary caught:", errorDetail);
    console.error("Component stack:", errorInfo?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground px-4" data-testid="error-boundary-fallback">
          <div className="text-center max-w-md space-y-4">
            <h1 className="text-2xl font-bold" data-testid="text-error-title">Something went wrong</h1>
            <p className="text-muted-foreground" data-testid="text-error-message">
              An unexpected error occurred. Please try again.
            </p>
            {this.state.errorMessage && (
              <details className="text-left text-xs bg-muted/50 rounded p-3 mt-2">
                <summary className="cursor-pointer text-muted-foreground">Error details</summary>
                <pre className="mt-2 whitespace-pre-wrap break-words text-destructive">
                  {this.state.errorMessage}
                </pre>
              </details>
            )}
            <div className="flex gap-3 justify-center">
              <button
                data-testid="button-go-back"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: null });
                  window.history.back();
                }}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background px-6 py-2 text-sm font-medium shadow-sm hover:bg-accent transition-colors"
              >
                Go back
              </button>
              <button
                data-testid="button-try-again"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
