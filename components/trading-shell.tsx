"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatDateTimeET } from "../lib/formatters";
import { stocks } from "../lib/market-catalog";
import { apiJson } from "./api-client";
import { useMarketData } from "./use-market-data";
import { Icon, LiveDot, TradebitMark, type IconName } from "./ui";

type NavItem = { label: string; href: string; icon: IconName };
type NavGroup = { label: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  { label: "Invest", items: [
    { label: "Overview", href: "/", icon: "grid" },
    { label: "Markets", href: "/markets", icon: "chart" },
    { label: "Watchlist", href: "/watchlist", icon: "bookmark" },
    { label: "Portfolio", href: "/portfolio", icon: "wallet" },
  ] },
  { label: "Activity", items: [
    { label: "Orders", href: "/orders", icon: "book" },
    { label: "Trade history", href: "/trade-history", icon: "calendar" },
    { label: "Deposits", href: "/deposits", icon: "wallet" },
  ] },
  { label: "Account", items: [
    { label: "Settings", href: "/settings", icon: "settings" },
    { label: "Help", href: "/support", icon: "help" },
  ] },
];

const mobileNav = navGroups[0].items;

type AuthState = {
  status: "loading" | "authenticated" | "unauthenticated";
  user?: { id: string; name: string; email: string };
};

type AccountMenuAnchor = "sidebar" | "topbar";

function isItemActive(item: NavItem, pathname: string) {
  const itemPath = item.href.split("#")[0];
  if (itemPath === "/markets" && pathname.startsWith("/symbol/")) return true;
  return pathname === itemPath;
}

function getMarketStatus(now: Date | null) {
  if (!now) return { label: "Market status", tone: "neutral" };
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const weekday = parts.find(part => part.type === "weekday")?.value || "Mon";
  const hour = Number(parts.find(part => part.type === "hour")?.value || 0);
  const minute = Number(parts.find(part => part.type === "minute")?.value || 0);
  const minutes = hour * 60 + minute;
  const open = 9 * 60 + 30;
  const close = 16 * 60;
  if (weekday === "Sat" || weekday === "Sun") return { label: "Closed · opens Mon 9:30 AM ET", tone: "neutral" };
  if (minutes < open) return { label: "Pre-market", tone: "neutral" };
  if (minutes >= close) return { label: "After hours", tone: "neutral" };
  const remaining = close - minutes;
  return { label: "Market open · closes in " + Math.floor(remaining / 60) + "h " + String(remaining % 60).padStart(2, "0") + "m", tone: "open" };
}

function getInitials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase() || "").join("") || "TB";
}

function AccountMenuView({ displayName, email, signOutError, signingOut, onOpenPortfolio, onSignOut }: { displayName: string; email?: string; signOutError: string; signingOut: boolean; onOpenPortfolio: () => void; onSignOut: () => void }) {
  return <div className="account-menu"><div className="account-menu-heading"><span><strong>{displayName}</strong><small>{email}</small></span></div><Link href="/portfolio" onClick={onOpenPortfolio}>Open portfolio <Icon name="chevron-right" size={13} /></Link>{signOutError && <p className="account-menu-error" role="alert">{signOutError}</p>}<button onClick={onSignOut} disabled={signingOut} aria-busy={signingOut}>{signingOut ? "Logging out..." : "Log out"}<Icon name="chevron-right" size={13} /></button></div>;
}

function NavGroupView({ group, pathname, watchlistCount, onNavigate }: { group: NavGroup; pathname: string; watchlistCount: number; onNavigate: () => void }) {
  return <div className="sidebar-nav-group"><span className="sidebar-nav-label">{group.label}</span><nav aria-label={group.label}>{group.items.map(item => <Link className={"nav-item " + (isItemActive(item, pathname) ? "active" : "")} href={item.href} key={item.label} onClick={onNavigate}><Icon name={item.icon} /><span>{item.label}</span>{item.label === "Watchlist" && <span className="nav-count">{watchlistCount}</span>}</Link>)}</nav></div>;
}

export function TradingShell({ children, title, eyebrow, hidePageHeading = false }: { children: ReactNode; title: string; eyebrow?: ReactNode; hidePageHeading?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, lastUpdated, refresh } = useMarketData(["NVDA"]);
  const [auth, setAuth] = useState<AuthState>({ status: "loading" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState<AccountMenuAnchor>("sidebar");
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [clock, setClock] = useState<Date | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const activeItem = navGroups.flatMap(group => group.items).find(item => isItemActive(item, pathname));
  const active = activeItem?.label || (pathname.startsWith("/symbol/") ? "Markets" : "Overview");
  const searchStock = stocks.find(stock => stock.symbol === query.trim().toUpperCase());
  const marketStatus = getMarketStatus(clock);
  const commandActions = useMemo(() => [
    { label: "Explore markets", href: "/markets" },
    { label: "Open portfolio", href: "/portfolio" },
    { label: "Review watchlist", href: "/watchlist" },
  ], []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then(response => response.json() as Promise<{ authenticated?: boolean; user?: AuthState["user"] }>)
      .then(payload => {
        if (cancelled) return;
        if (payload.authenticated && payload.user) setAuth({ status: "authenticated", user: payload.user });
        else {
          setAuth({ status: "unauthenticated" });
          router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAuth({ status: "unauthenticated" });
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      });
    return () => { cancelled = true; };
  }, [router]);

  useEffect(() => {
    const onAuthExpired = () => {
      setAuth({ status: "unauthenticated" });
      setAccountOpen(false);
      setMenuOpen(false);
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    };
    window.addEventListener("tradebit:auth-expired", onAuthExpired);
    return () => window.removeEventListener("tradebit:auth-expired", onAuthExpired);
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    if (auth.status !== "authenticated") return undefined;
    const loadWatchlistCount = () => {
      apiJson<{ symbols?: unknown }>("/api/user/watchlist", { cache: "no-store" })
        .then(payload => { if (!cancelled && Array.isArray(payload.symbols)) setWatchlistCount(payload.symbols.length); })
        .catch(() => { /* Non-critical nav metadata. */ });
    };
    const onUserDataChanged = (event: Event) => {
      const resource = (event as CustomEvent<{ resource?: string }>).detail?.resource;
      if (resource === "watchlist") loadWatchlistCount();
    };
    loadWatchlistCount();
    window.addEventListener("tradebit:user-data-changed", onUserDataChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("tradebit:user-data-changed", onUserDataChanged);
    };
  }, [auth.status, pathname]);

  useEffect(() => {
    const updateClock = () => setClock(new Date());
    updateClock();
    const interval = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => document.querySelector<HTMLInputElement>(".global-search input")?.focus(), 0);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const closeMenu = () => setMenuOpen(false);
  const signOut = async () => {
    if (signingOut) return;
    setAccountOpen(false);
    setSignOutError("");
    setSigningOut(true);
    try {
      await apiJson<{ authenticated: false }>("/api/auth/logout", { method: "POST" });
      setAuth({ status: "unauthenticated" });
      router.replace("/login");
    } catch (error) {
      setSigningOut(false);
      setAccountOpen(true);
      setSignOutError(error instanceof Error ? error.message : "Could not log out. Try again.");
    }
  };
  const updateQuery = (value: string) => { setQuery(value); setSearchOpen(true); };
  const openSearchResult = () => {
    if (searchStock) router.push("/symbol/" + searchStock.symbol);
    else router.push("/markets");
    setSearchOpen(false);
  };
  const degraded = status === "degraded" || status === "offline";
  if (auth.status !== "authenticated") return <main className="auth-loading"><TradebitMark size={34} /><span>{auth.status === "loading" ? "Checking your secure session..." : "Taking you to sign in..."}</span></main>;
  const displayName = auth.user?.name || "Tradebit user";
  const initials = getInitials(displayName);

  return <main className="app-shell">
    <div className="paper-bar" aria-label="Paper trading mode" title="Orders are simulated. No real money."><span /></div>
    <aside className={"sidebar " + (menuOpen ? "sidebar-open" : "")}>
      <div className="sidebar-panel">
        <div className="brand-row"><Link href="/" className="brand-lockup" onClick={closeMenu}><TradebitMark size={30} /><span className="brand-name">tradebit</span></Link><button className="icon-button sidebar-close" aria-label="Close navigation" onClick={closeMenu}><Icon name="close" size={17} /></button></div>
        <div className="account-menu-wrap"><button className="account-switcher" aria-expanded={accountOpen && accountAnchor === "sidebar"} onClick={() => { setAccountAnchor("sidebar"); setAccountOpen(value => accountAnchor === "sidebar" ? !value : true); }}><span><strong>{displayName}</strong><small>Personal workspace</small></span><Icon name="chevron-down" size={15} /></button>{accountOpen && accountAnchor === "sidebar" && <AccountMenuView displayName={displayName} email={auth.user?.email} signOutError={signOutError} signingOut={signingOut} onOpenPortfolio={() => { setAccountOpen(false); closeMenu(); }} onSignOut={() => void signOut()} />}</div>
        {navGroups.map(group => <NavGroupView key={group.label} group={group} pathname={pathname} watchlistCount={watchlistCount} onNavigate={closeMenu} />)}
        <section className="sidebar-protection" aria-label="Account safeguards"><div className="protection-icon"><Icon name="check" size={15} /></div><div><strong>Account safeguards</strong><span>Orders use quantity, balance, and reserve checks.</span></div></section>
        <div className="sidebar-footer"><div className="secure-copy"><LiveDot /> Secure session</div><span className="version-copy">Tradebit for Web · v1.1</span></div>
      </div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={closeMenu} />}
    <section className="content-area">
      <header className="topbar">
        <div className="mobile-brand"><button className="icon-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button><Link href="/" className="mobile-brand-lockup"><TradebitMark size={24} /><span className="brand-name">tradebit</span></Link></div>
        <div className="topbar-location"><span>Invest</span><Icon name="chevron-right" size={13} /><span className="muted">{active}</span></div>
        <div className="topbar-actions">
          <div className={"global-search " + (searchOpen ? "search-open" : "")}><Icon name="search" size={17} /><input aria-label="Search stocks and actions" value={query} onFocus={() => setSearchOpen(true)} onChange={event => updateQuery(event.target.value)} placeholder="Search stocks" onKeyDown={event => { if (event.key === "Enter") openSearchResult(); }} /><span className="search-hint">⌘ K</span>{searchOpen && <div className="command-palette" role="listbox">{query.trim() && searchStock ? <button type="button" className="command-result" onClick={openSearchResult}><strong>{searchStock.symbol}</strong><small>{searchStock.name} · Trade {searchStock.symbol}</small></button> : query.trim() ? <button type="button" className="command-result" onClick={openSearchResult}><strong>Search markets</strong><small>No exact symbol match. Open the market directory.</small></button> : <><span className="command-label">Quick actions</span>{commandActions.map(action => <Link href={action.href} key={action.href} onClick={() => setSearchOpen(false)}>{action.label}</Link>)}</>}</div>}</div>
          <span className="market-status-chip" data-tone={marketStatus.tone}>{marketStatus.label}</span>
          <span className="data-health-dot" title={status === "live" ? "Data: IEX · updated " + formatDateTimeET(lastUpdated || new Date()) : "Market data unavailable"} />
          <span className="paper-chip" title="Orders are simulated. No real money.">Paper</span>
          <div className="notification-wrap"><button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotificationsOpen(value => !value)}><Icon name="bell" /><span className="notification-dot" /></button>{notificationsOpen && <div className="popover shell-notifications"><div className="popover-heading"><strong>Notifications</strong><button className="text-link" onClick={() => setNotificationsOpen(false)}>Close</button></div><div className="notification-item"><span className="notification-icon"><Icon name="trend" size={14} /></span><span><strong>Safeguards enabled</strong><small>Order limits and reserve checks are applied.</small></span></div></div>}</div>
          <div className="topbar-account-wrap"><button className="topbar-avatar" aria-label="Open account menu" aria-expanded={accountOpen && accountAnchor === "topbar"} onClick={() => { setAccountAnchor("topbar"); setAccountOpen(value => accountAnchor === "topbar" ? !value : true); }}>{initials}</button>{accountOpen && accountAnchor === "topbar" && <AccountMenuView displayName={displayName} email={auth.user?.email} signOutError={signOutError} signingOut={signingOut} onOpenPortfolio={() => setAccountOpen(false)} onSignOut={() => void signOut()} />}</div>
        </div>
      </header>
      {degraded && <div className="data-alert" role="status"><span>Quotes delayed. Last update {lastUpdated ? formatDateTimeET(lastUpdated) : "unavailable"}.</span><button className="ghost-button" onClick={refresh}>Retry</button></div>}
      <div className={"page-content " + (hidePageHeading ? "page-content-symbol" : "")} data-has-context={Boolean(eyebrow)}>{!hidePageHeading && <div className="page-heading"><h1>{title}</h1></div>}{children}</div>
    </section>
    <nav className="mobile-tabbar" aria-label="Primary navigation">{mobileNav.map(item => <Link className={isItemActive(item, pathname) ? "active" : ""} href={item.href} key={item.label}><Icon name={item.icon} size={19} /><span>{item.label}</span></Link>)}</nav>
  </main>;
}
