import React from "react";
import { AlertTriangle, RefreshCw, Trash2 } from "lucide-react";

interface Props {
  children: React.ReactNode;
  storageType: "session" | "local";
  storageKeyPrefix: string;
}

interface State {
  hasError: boolean;
  errorMessage: string | null;
}

export class ChecklistErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : String(error);
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error("ChecklistErrorBoundary caught:", error);
    console.error("Component stack:", errorInfo?.componentStack);
  }

  clearStorageAndReload = () => {
    try {
      const storage = this.props.storageType === "session" ? sessionStorage : localStorage;
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(this.props.storageKeyPrefix)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        storage.removeItem(key);
      }
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4" data-testid="checklist-error-boundary">
          <div className="text-center max-w-md space-y-4">
            <div className="flex justify-center">
              <AlertTriangle className="h-12 w-12 text-amber-500" />
            </div>
            <h2 className="text-xl font-semibold" data-testid="text-checklist-error-title">
              This page encountered an error
            </h2>
            <p className="text-muted-foreground text-sm" data-testid="text-checklist-error-message">
              Something went wrong loading this checklist. This may be caused by corrupted saved data.
            </p>
            {this.state.errorMessage && (
              <details className="text-left text-xs bg-muted/50 rounded p-3">
                <summary className="cursor-pointer text-muted-foreground">Error details</summary>
                <pre className="mt-2 whitespace-pre-wrap break-words text-destructive">
                  {this.state.errorMessage}
                </pre>
              </details>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                data-testid="button-reload-page"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm hover:bg-accent transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Reload page
              </button>
              <button
                data-testid="button-clear-storage-reload"
                onClick={this.clearStorageAndReload}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                Clear saved data & reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
