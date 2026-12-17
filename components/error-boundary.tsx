"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode; label?: string };
type State = { hasError: boolean; reference?: string };

function createReference() {
  return globalThis.crypto?.randomUUID?.() || `ui-${Date.now().toString(36)}`;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error) {
    void error;
    return { hasError: true, reference: createReference() };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Tradebit component error", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <section className="component-error" role="alert"><div className="route-error-mark">!</div><strong>{this.props.label || "This panel"} is unavailable</strong><span>Refresh the page to restore this workspace surface.</span><button className="text-link" onClick={() => window.location.reload()}>Refresh workspace</button>{this.state.reference && <small>{this.state.reference}</small>}</section>;
  }
}
