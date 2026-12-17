"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TradingShell } from "../../components/trading-shell";
import { Icon } from "../../components/ui";

export default function SettingsPage() {
  const [userName, setUserName] = useState("Loading profile...");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then(response => response.json() as Promise<{ authenticated?: boolean; user?: { name?: string } }>)
      .then(payload => {
        if (!cancelled && payload.authenticated && payload.user?.name?.trim()) setUserName(payload.user.name.trim());
      })
      .catch(() => { /* TradingShell owns the auth redirect. */ });
    return () => { cancelled = true; };
  }, []);

  return <TradingShell title="Settings">
    <div className="workspace-intro"><p className="intro">Review the controls around your Tradebit workspace.</p></div>
    <div className="settings-grid">
      <section className="card settings-panel"><div className="panel-heading"><div><span className="section-kicker">Workspace</span><h2>Account profile</h2></div><Icon name="settings" size={18} /></div><div className="settings-list"><div><span>Name</span><strong>{userName}</strong></div><div><span>Account type</span><strong>Personal</strong></div><div><span>Session</span><strong>Signed, same-origin session</strong></div></div></section>
      <section className="card settings-panel"><div className="panel-heading"><div><span className="section-kicker">Trading safeguards</span><h2>Protection defaults</h2></div><Icon name="check" size={18} /></div><div className="settings-list"><div><span>Buying-power reserve</span><strong>5%</strong></div><div><span>Order validation</span><strong>Quantity, holdings, and notional checks</strong></div><div><span>Duplicate submissions</span><strong>Idempotency keys enabled</strong></div></div></section>
      <section className="card settings-panel settings-wide"><div className="panel-heading"><div><span className="section-kicker">Data boundary</span><h2>How Tradebit uses market data</h2></div><Icon name="layers" size={18} /></div><p className="muted-copy">Market quotes and historical bars are read-only inputs. Your balance, positions, watchlist, alerts, and order history are stored in your Tradebit account namespace.</p><Link className="secondary-button" href="/support">Read support notes <Icon name="chevron-right" size={14} /></Link></section>
    </div>
  </TradingShell>;
}
