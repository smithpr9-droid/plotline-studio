import { Component, type ReactNode } from "react";
import { Shell } from "./components/Shell";
import { StudioProvider } from "./studio";

class ErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    if (this.state.message) {
      return (
        <div className="loading">
          <p className="wordmark static">PLOTLINE</p>
          <h1>The studio hit a snag</h1>
          <p>{this.state.message}</p>
          <button className="btn btn-gold" type="button" onClick={() => window.location.reload()}>
            Reload Plotline
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <StudioProvider>
        <Shell />
      </StudioProvider>
    </ErrorBoundary>
  );
}
