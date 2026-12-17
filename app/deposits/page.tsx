"use client";

import Link from "next/link";
import { TradingShell } from "../../components/trading-shell";
import { Icon } from "../../components/ui";

export default function DepositsRoute() {
  return <TradingShell title="Deposit">
    <section className="card deposit-panel">
      <div className="deposit-panel-icon"><Icon name="wallet" size={21} /></div>
      <span className="section-kicker">Cash</span>
      <h2>Fund your account</h2>
      <p>Funding rails are not connected in this environment. Your balance remains isolated from external brokerage accounts.</p>
      <div className="empty-actions"><Link className="secondary-button" href="/portfolio#cash">View cash</Link><Link className="primary-button" href="/support">Get help</Link></div>
    </section>
  </TradingShell>;
}
