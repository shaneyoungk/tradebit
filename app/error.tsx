"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Tradebit route error", error); }, [error]);
  return <main className="route-error"><div className="route-error-mark">!</div><span className="section-kicker">Workspace interruption</span><h1>That surface needs a refresh.</h1><p>We could not finish loading this view. Your account and submitted orders are unchanged.</p><div className="route-error-actions"><button className="primary-button" onClick={() => reset()}>Try again</button><Link className="secondary-button" href="/">Return to overview</Link></div>{error.digest && <small>Reference {error.digest}</small>}</main>;
}
