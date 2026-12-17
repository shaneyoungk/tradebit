import Link from "next/link";
import { TradingShell } from "../../components/trading-shell";
import { Icon } from "../../components/ui";

export default function SupportPage() {
  return <TradingShell title="Help & support">
    <div className="workspace-intro"><p className="intro">Find the next place to review a position, order, or market decision.</p></div>
    <div className="support-grid">
      <section className="card support-panel"><span className="section-kicker">Before you trade</span><h2>Use a symbol workspace</h2><p>Open a market, compare price history, review company context, then use the order ticket only after the price and quantity are clear.</p><Link className="primary-button" href="/markets">Explore markets <Icon name="chevron-right" size={14} /></Link></section>
      <section className="card support-panel"><span className="section-kicker">Account questions</span><h2>Review your records</h2><p>Balances, holdings, alerts, watchlist changes, and orders are scoped to your Tradebit account namespace.</p><div className="support-links"><Link href="/portfolio">Open portfolio <Icon name="chevron-right" size={14} /></Link><Link href="/trade-history">Open trade history <Icon name="chevron-right" size={14} /></Link><Link href="/settings">Review settings <Icon name="chevron-right" size={14} /></Link></div></section>
      <section className="card support-panel support-wide"><span className="section-kicker">Data quality</span><h2>When a quote is unavailable</h2><p>Tradebit keeps the workspace honest: unavailable market data is shown as unavailable, historical charts do not fall back to invented values, and order submission is blocked when a reference price cannot be verified.</p><div className="support-status"><Icon name="help" size={15} /> Data and account errors are surfaced without exposing credentials.</div></section>
    </div>
  </TradingShell>;
}
