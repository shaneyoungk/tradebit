"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { apiJson } from "./api-client";
import { Icon, TradebitMark } from "./ui";

type AuthMode = "login" | "signup";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login") || value.startsWith("/signup")) return "/";
  return value;
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"checking" | "ready" | "submitting" | "error">("checking");
  const [error, setError] = useState("");
  const [nextPath, setNextPath] = useState("/");

  useEffect(() => {
    const target = safeNext(new URLSearchParams(window.location.search).get("next"));
    setNextPath(target);
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then(response => response.json() as Promise<{ authenticated?: boolean }>)
      .then(payload => {
        if (payload.authenticated) window.location.replace(target);
        else setStatus("ready");
      })
      .catch(() => setStatus("ready"));
  }, []);

  const passwordChecks = useMemo(() => [
    { label: "12+ characters", valid: password.length >= 12 },
    { label: "Uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "Number", valid: /\d/.test(password) },
  ], [password]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("submitting");
    setError("");
    try {
      await apiJson(`/api/auth/${isSignup ? "signup" : "login"}`, {
        method: "POST",
        body: JSON.stringify(isSignup ? { name, email, password } : { email, password }),
      });
      window.location.replace(nextPath);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Authentication failed. Try again.");
      setStatus("error");
    }
  };

  if (status === "checking") return <main className="auth-loading"><TradebitMark size={34} /><span>Checking your secure session...</span></main>;

  return <main className="auth-shell">
    <section className="auth-aside" aria-label="Tradebit benefits">
      <div className="auth-aside-top"><Link href="/" className="auth-brand"><TradebitMark size={34} /><span>tradebit</span></Link><span className="auth-mode-chip"><span /> Paper workspace</span></div>
      <div className="auth-aside-copy"><span className="section-kicker">A calmer way to compare</span><h1>Make your next market decision with a little more context.</h1><p>Keep your shortlist, account view, and guarded paper orders in one focused workspace.</p></div>
      <div className="auth-benefits"><div><span className="auth-benefit-icon"><Icon name="bookmark" size={16} /></span><span><strong>Your workspace follows you</strong><small>Watchlist, holdings, alerts, and order history stay tied to your account.</small></span></div><div><span className="auth-benefit-icon"><Icon name="eye" size={16} /></span><span><strong>See the decision surface</strong><small>Move from a market signal to company context and a considered order.</small></span></div><div><span className="auth-benefit-icon"><Icon name="check" size={16} /></span><span><strong>Guardrails are part of the flow</strong><small>Every paper order checks cash, quantity, ownership, and price distance.</small></span></div></div>
      <p className="auth-aside-foot"><span className="auth-status-dot" /> Session security is handled server-side.</p>
    </section>
    <section className="auth-form-side">
      <div className="auth-form-card">
        <div className="auth-form-heading"><span className="auth-form-icon"><Icon name={isSignup ? "plus" : "check"} size={18} /></span><span className="section-kicker">{isSignup ? "Create your workspace" : "Welcome back"}</span><h2>{isSignup ? "Start with a clear view." : "Pick up where you left off."}</h2><p>{isSignup ? "Create an account to keep your portfolio state and market shortlist persistent." : "Sign in to access your saved symbols, portfolio, and paper trading history."}</p></div>
        {error && <div className="auth-error" role="alert"><Icon name="info" size={16} /><span>{error}</span></div>}
        <form className="auth-form" onSubmit={submit} noValidate>
          {isSignup && <label className="auth-field"><span>Your name</span><span className="auth-input"><Icon name="grid" size={16} /><input autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your full name" required minLength={2} maxLength={80} /></span></label>}
          <label className="auth-field"><span>Email address</span><span className="auth-input"><Icon name="info" size={16} /><input type="email" autoComplete="email" inputMode="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required maxLength={254} /></span></label>
          <label className="auth-field"><span>Password</span><span className="auth-input"><Icon name="check" size={16} /><input type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" required minLength={isSignup ? 12 : 1} maxLength={128} /><button type="button" className="auth-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(value => !value)}><Icon name={showPassword ? "eye-off" : "eye"} size={16} /></button></span></label>
          {isSignup && <div className="password-guidance" aria-label="Password requirements">{passwordChecks.map(check => <span className={check.valid ? "valid" : ""} key={check.label}><Icon name={check.valid ? "check" : "info"} size={12} />{check.label}</span>)}</div>}
          <button className="auth-submit" type="submit" disabled={status === "submitting"}>{status === "submitting" ? "Securing your session..." : isSignup ? "Create account" : "Sign in"}<Icon name="chevron-right" size={16} /></button>
        </form>
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Tradebit?"} <Link href={isSignup ? `/login${nextPath === "/" ? "" : `?next=${encodeURIComponent(nextPath)}`}` : `/signup${nextPath === "/" ? "" : `?next=${encodeURIComponent(nextPath)}`}`}>{isSignup ? "Sign in" : "Create an account"}</Link></p>
        <p className="auth-legal">By continuing, you agree to use Tradebit for simulated paper trading. Market data may be delayed and is provided for research, not investment advice.</p>
      </div>
      <div className="auth-security-note"><Icon name="check" size={15} /><span><strong>Built for a private workspace</strong><small>Your password is never stored in plaintext. Sessions use an HTTP-only cookie and expire automatically.</small></span></div>
    </section>
  </main>;
}
