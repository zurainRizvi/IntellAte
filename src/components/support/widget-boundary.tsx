"use client";

import Link from "next/link";
import { Component, type ReactNode } from "react";

/**
 * If a card inside the chat ever fails to render, only that card is replaced
 * (with a link to its own page); the conversation keeps working.
 */
export class WidgetBoundary extends Component<{ children: ReactNode; href: string; label: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[noor] a card failed to show", error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="call-card" role="note">
        <span className="call-sub">This card didn&apos;t load properly.</span>
        <Link className="call-primary support-link" href={this.props.href}>
          {this.props.label}
        </Link>
      </div>
    );
  }
}
