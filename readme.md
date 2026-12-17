# Tradebit

Tradebit is a focused paper-trading workspace for researching U.S. equities, comparing market movement, managing a personal watchlist, and placing guarded paper orders.

Try the deployed application at [tradebit.vercel.app](https://tradebit.vercel.app).

The project was built as an end-to-end take-home trading app. It is designed as a foundation a product team can continue building on, rather than a static visual prototype.

## Current implementation snapshot

Tradebit is now wired as a complete authenticated application rather than a presentation-only dashboard:

- **Identity and sessions:** signup, login, session inspection, logout, expiry redirects, generic authentication errors, HTTP-only same-origin cookies, and server-side session revocation.
- **Personal account state:** the authenticated user’s name appears in the greeting, profile menu, and settings; balances, buying power, positions, orders, watchlist entries, alerts, and equity history are isolated by user.
- **Market boundary:** Alpaca is used only through server-side market-data adapters for quotes, snapshots, historical bars, company metadata, and the quote stream. It is never used as the source of a shared user portfolio.
- **Paper execution:** orders are validated on the server with ownership, quantity, notional, reserve, limit-price, rate-limit, and idempotency checks before the user record is updated.
- **Recovery behavior:** the app has route and global error boundaries, degraded-data states, retry actions, optimistic watchlist rollback, expired-session handling, and explicit loading/empty states.
- **Product surface:** the topbar profile menu is anchored to the profile control, the sidebar account menu remains independent, and navigation follows the journey from discovery to research, review, and portfolio history.

The repository intentionally keeps the implementation seams visible for review: browser components own interaction and presentation, Next.js route handlers form the backend-for-frontend boundary, server-only modules own credentials and persistence, and the user store can switch between the Neon production adapter and the local development fallback without changing page contracts.

> **Persistence note:** deployed environments use a dedicated Neon PostgreSQL database connected through Vercel. Local development can omit `DATABASE_URL` and use the ignored `.data/` fallback. Do not commit `.env.local`, `alpaca.md`, `.data/`, or provider credentials. Use `.env.example` as the public configuration contract.

## What the app does

- Browses a curated stock universe with company names, logos, prices, daily movement, and compact trend charts.
- Receives quote updates through a server-side Alpaca WebSocket connection and forwards them to the browser through server-sent events.
- Opens a focused symbol workspace with quote context, historical chart ranges, company information, position data, order entry, alerts, and risk guidance.
- Stores each browser user's account balance, positions, order history, watchlist, and price alerts independently.
- Supports paper buy and sell orders with quantity, notional, buying-power, ownership, and limit-price guardrails.
- Organizes discovery into popular names, top gainers, top losers, and index funds.
- Provides responsive navigation, keyboard-accessible controls, error boundaries, loading states, empty states, and recovery actions.

## Frontend overhaul

The interface is organized around a decision journey rather than a single component-heavy dashboard:

```text
Orient        -> Overview: account truth, watchlist strip, holdings preview
Compare       -> Markets: searchable universe, category filters, watchlist actions
Research      -> Symbol workspace: provider quote, real historical bars, company facts
Protect       -> Order review: stepper/presets, balance/ownership checks, reserve policy
Record        -> Portfolio: user-owned holdings, cash, orders, and allocation
```

The navigation is one static sidebar plus one global search. The duplicate icon rail and duplicate sidebar search were removed because they created two competing information architectures. Settings and Help & support are first-class routes so navigation does not point at dead destinations.

The visual system uses a neutral surface, dark ink, one green brand accent, and semantic red only for negative movement or a sell action. Cards group a decision rather than decorate every field. Spacing, control heights, focus states, reduced-motion behavior, and responsive breakpoints are shared through `app/globals.css`; icons and brand marks remain in `components/ui.tsx` for consistent styling.

Financial values are never invented to make the UI look populated. Catalog metadata can provide a name, sector, logo, and company profile, but price, percentage movement, chart bars, and provider snapshots are shown as unavailable until Alpaca returns them. The symbol workspace does not substitute a synthetic chart when historical data fails.

Interactions are local to the journey that owns them: chart controls stay in the symbol workspace, filters stay in the market table, and account resources load in parallel. Watchlist changes roll back on failure; orders require a review modal and idempotency key; alerts show save/remove feedback; and provider or account failures resolve to visible recovery states.

## Original requirements checklist

The original product brief requirements are covered as follows:

- [x] **Stock list** — markets show each asset's symbol, company name, logo, current price, percentage movement, and trend.
- [x] **Quote updates** — the server maintains the Alpaca market stream; the client receives updates from `/api/market/stream` and falls back to periodic snapshots.
- [x] **Stock detail** — selecting a symbol opens `/symbol/[symbol]` with quote data, historical chart ranges, company details, and a paper order ticket.
- [x] **Historical performance** — charts support multiple ranges, hover details, zoom, pan, overlays, volume, and current-price/order-price reference lines where applicable.
- [x] **Watchlist** — the bookmark action adds or removes symbols and persists the result to the current user's backend record.
- [x] **Original UI direction** — Tradebit uses a calm, flat workspace system with a restrained green accent, tonal surfaces, compact data density, and clear action hierarchy.
- [x] **Maintainable foundation** — the code is organized into route-level pages, reusable components, server-only integrations, a market catalog, a user store, and committed AI workflow configuration.

The original brief describes favorites as a star action. Tradebit uses a bookmark action instead so the interface stays consistent with the product direction.

## Product flows

### Discover a market

1. Open the Overview page.
2. Scan your watchlist strip or the Market pulse categories.
3. Choose a symbol to open its workspace.
4. Review price movement, company context, chart ranges, and reference data.

### Build a watchlist

1. Open Markets or Watchlist.
2. Search by symbol or company name.
3. Use the bookmark action on a row.
4. Return to Watchlist to review the saved symbols.

### Place a paper order

1. Open a symbol workspace.
2. Select Buy or Sell.
3. Choose Market or Limit order type.
4. Enter a quantity with the stepper or use the 25/50/75/Max presets.
5. Review the estimated notional, reference price, and risk message.
6. Submit the order after the validation checks pass.

Paper orders are recorded in Tradebit's user store. They are not submitted to Alpaca's brokerage order endpoint.

## Data ownership and service boundaries

Tradebit deliberately separates market data from user data.

| Data | Source | Scope |
| --- | --- | --- |
| Stock quotes, snapshots, bars, and stream updates | Alpaca market-data API and WebSocket | Shared market data |
| Account balance and buying power | Tradebit user store | Unique per user |
| Positions | Tradebit user store | Unique per user |
| Orders and trading history | Tradebit user store | Unique per user |
| Watchlist | Tradebit user store | Unique per user |
| Price alerts | Tradebit user store | Unique per user |

Authentication is available through `/login` and `/signup`. A successful login creates a server-side session record for the registered user and sets only an opaque, HTTP-only `tradebit_user_session` token in the browser. Account, portfolio, order, watchlist, and alert APIs resolve the user from that session; the browser cannot choose a `userId`.

In local development without `DATABASE_URL`, user data is written to `.data/tradebit-users.json`. The `.data/` directory is ignored by Git, created with restricted permissions, and written through a temporary file followed by an atomic rename. Deployed environments use Neon PostgreSQL through Vercel. The Neon adapter stores the user-owned ledger as JSONB behind normalized user/session tables and performs mutations in database transactions with row locking, preserving the repository contract without coupling routes to SQL.

## Security model

The security boundary is server-first: the browser can request application data and actions, but it cannot choose an account, call Alpaca directly, or supply provider credentials. The threat model covers browser tampering, cross-site mutations, duplicate submissions, unbounded input, arbitrary provider proxying, provider failures, local persistence corruption, and accidental disclosure of implementation errors.

The controls currently implemented are:

| Risk | Current control | Why it exists |
| --- | --- | --- |
| Provider credential exposure | `lib/alpaca.ts` is server-only, reads environment variables only, validates the configured provider origin, applies an eight-second timeout, and overwrites internal provider-auth headers with the configured credentials. | Keeps Alpaca secrets out of client bundles and prevents a request from redirecting the adapter to an arbitrary host. |
| Arbitrary market proxying | Market routes accept only symbols from the curated catalog and bounded chart ranges. Snapshot requests are limited to a small unique set and responses are filtered back to the requested set. | Prevents the BFF from becoming an unrestricted upstream proxy and keeps the UI's domain model predictable. |
| Credential storage | Passwords are derived with Node `scrypt` using a per-user random salt. Only the encoded salt and derived key are persisted; plaintext passwords never enter the store. | Makes a database or local-file disclosure substantially less useful than storing a reusable password. |
| Login abuse | Login and signup use generic public failure messages, bounded JSON bodies, normalized input, and process-local IP/email rate limits. Login still performs a password derivation when an email is unknown. | Reduces account enumeration, brute-force attempts, and obvious timing differences without leaking credential details. |
| Session tampering | The browser holds an opaque random token; only its SHA-256 hash and expiry are persisted server-side. The cookie is `httpOnly`, `sameSite=strict`, and `secure` in production, and session records are rotated on login. | Prevents client-side JavaScript from reading the credential and avoids placing user identity or secrets in the cookie payload. |
| Cross-site mutations | Watchlist, alert, and order mutations require a same-origin request in addition to the strict cookie policy. | Provides a server-side CSRF check instead of relying only on browser behavior. |
| Unbounded or malformed input | JSON mutations require the JSON content type, are capped at 16 KiB, and validate symbol membership, finite numeric values, positive quantities, allowed enums, and business limits. | Keeps invalid input out of the store and reduces denial-of-service and parser abuse risk. |
| Brute force and accidental repeats | User mutations have per-session in-memory rate limits. Orders accept an `Idempotency-Key`; retries return the previously recorded order instead of creating another fill. | Protects a paper account from rapid repeated actions and network retry duplication. |
| Unsafe paper execution | A provider reference quote is required before an order, then quantity, notional, buying-power reserve, price deviation, and sell ownership are checked before one user-store update. | Fails closed when pricing is unavailable and keeps the simulated account internally consistent. |
| Error and provider disclosure | Route handlers return stable error codes and generic public messages while logging a short server-side scope and message. Raw provider payloads and credentials are not sent to the browser. | Gives users actionable recovery states without turning the API into an information leak. |
| Persistence failure | The local store does not silently replace malformed data with an empty account. Writes use restricted file permissions and an atomic rename. | A disk or serialization problem must fail visibly rather than erase a user's local state. |
| Browser and framing attacks | `next.config.mjs` supplies CSP, `frame-ancestors`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `nosniff`, and production HSTS headers. | Establishes a defense-in-depth browser policy at the application boundary. |
| Stream lifecycle abuse | The Alpaca WebSocket is shared by active subscribers, subscriptions are reference-counted, idle sockets close, provider messages are parsed defensively, and disconnected SSE clients are cleaned up. | Prevents abandoned browser tabs from retaining upstream subscriptions and keeps bad provider messages from crashing the stream. |

The important boundary is explicit: market data is public reference data, while every user-owned resource is resolved from an authenticated server session. Neon now provides durable production persistence for credentials, sessions, balances, positions, orders, watchlists, alerts, and equity history. Email verification, password recovery, MFA or passkeys, durable distributed rate limiting, durable idempotency records, session/device management, and an append-only audit trail remain deliberate production-hardening follow-ups.

### Authentication and session flow

```text
Signup or login form
  -> same-origin JSON request
  -> body/content-type/field validation
  -> scrypt password verification
  -> opaque random session token
  -> SHA-256 token hash stored with user and expiry
  -> HTTP-only SameSite=Strict cookie
  -> protected route resolves user server-side
```

The implementation is split by responsibility:

- `components/auth-page.tsx` owns the login/signup experience, password visibility, inline validation, loading/error states, and safe internal `next` redirects.
- `app/api/auth/*` owns signup, login, session inspection, and logout. Authentication failures intentionally return a generic message rather than revealing whether an email exists.
- `lib/auth-validation.ts` normalizes and bounds names, email addresses, and passwords before they reach persistence.
- `lib/auth-crypto.ts` owns password derivation, constant-time comparison, opaque session-token generation, and token hashing.
- `lib/user-session.ts` owns the cookie contract and the `getRequiredUserId()` server boundary.
- `lib/user-store.ts` owns users, sessions, and user-owned trading state behind one serialized persistence seam.

The UI also performs a client-side session check so unauthenticated users are redirected before protected screens render. That is a navigation experience, not the security boundary: the API handlers independently reject missing or expired sessions with `401 AUTHENTICATION_REQUIRED`. The shared client transport converts an expired-session response into a shell-level redirect, while logout waits for the backend revocation response before navigating away. Public market-data endpoints remain separate because Alpaca data is not user-owned.

## Error-handling strategy

Errors are treated as part of the product contract rather than incidental exceptions.

- `lib/http.ts` centralizes response headers, JSON parsing, body-size limits, same-origin checks, rate limiting, and safe error responses. Routes use stable categories such as `BAD_REQUEST`, `FORBIDDEN`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `RATE_LIMITED`, `QUOTE_UNAVAILABLE`, and `INTERNAL_ERROR`.
- Server handlers validate at the boundary, log a scoped diagnostic, and return a recovery-oriented message. A provider's raw message is never used as the public response contract.
- `components/api-client.ts` is the client-side transport adapter. It handles non-JSON responses, preserves the server's status/code, and gives components one consistent fetch shape.
- Optimistic watchlist updates have rollback and inline failure feedback. Order and alert flows expose submission, rejected, and retry states. The market-data hook falls back from SSE to polling and marks the connection as degraded or offline instead of presenting stale data as healthy.
- Route-level, global, and component error boundaries provide a recovery surface. The UI shows a safe reference ID rather than an exception message, while the full error remains available to server logs or development diagnostics.
- Stream parsing is defensive and stream cleanup is explicit. A malformed provider event is ignored or converted into a degraded status; it cannot terminate the entire request process.

This creates a predictable distinction between user-correctable errors (validation, guardrails, rate limits), dependency errors (quote/provider unavailable), and unexpected failures (generic internal error with a reference).

## Trading protection

Paper execution is intentionally conservative. The default limits are defined in [`lib/trading-risk.ts`](./lib/trading-risk.ts):

- Maximum order quantity: **1,000 shares**
- Maximum order notional: **$25,000**
- Buying-power reserve: **5%**
- Maximum limit-price deviation from the market reference: **10%**
- Sell quantity cannot exceed the user's current position
- Buy and sell operations update the user's account, positions, and order history together
- A missing or invalid market reference blocks the order

These are product guardrails for a paper-trading exercise, not financial advice or a replacement for a regulated broker's controls.

## Technical architecture

```text
app/
  page.tsx                         Overview route
  markets/page.tsx                 Markets route
  portfolio/page.tsx               Portfolio route
  watchlist/page.tsx               Watchlist route
  symbol/[symbol]/page.tsx         Symbol workspace route with catalog validation
  settings/page.tsx                 Account and safeguard settings
  support/page.tsx                  Product guidance and data-quality help
  login/page.tsx                    Login route
  signup/page.tsx                   Signup route
  api/auth/*                        Signup, login, session, and logout endpoints
  api/market/*                     Market-data endpoints and event stream
  api/trading/*                    User account, positions, and orders
  api/user/*                       User watchlist and alert endpoints
  error.tsx                        Route-level error UI
  global-error.tsx                 Global error UI
components/
  auth-page.tsx                     Shared login/signup experience
  trading-shell.tsx                Shared navigation and workspace chrome
  overview-page.tsx                Account overview
  overview-stock-strip.tsx         Featured market carousel
  home-market-sections.tsx         Category-led market discovery
  performance-panel.tsx            Reusable performance panel
  symbol-workspace.tsx             Chart, company context, and order flow
  market-table.tsx                 Searchable and filterable market table
  portfolio-page.tsx               Portfolio balances, holdings, and history
  ui.tsx                           Icons, logos, charts, and shared primitives
lib/
  auth-crypto.ts                    Password derivation and session-token primitives
  auth-validation.ts                Credential and identity validation
  alpaca.ts                        Server-only Alpaca client and normalization
  alpaca-stream.ts                 Server-side market WebSocket bridge
  market-catalog.ts                Curated symbols, profiles, groups, and series
  user-session.ts                  Server-only user identity seam
  user-store.ts                    Persistence adapter (Neon in deployment, local fallback)
  neon-user-store.ts               Neon schema, transactions, and user/session persistence
  user-store-local.ts              Single-process development fallback
  user-store-types.ts              Shared user-domain types
  trading-risk.ts                  Order guardrail defaults
.agents/skills/                    Committed AI design and engineering guidance
public/                             Tradebit brand assets
```

## Architectural decisions

The architecture is organized around two different kinds of truth:

1. **Market truth** comes from Alpaca. Quotes, snapshots, historical bars, and stream updates are external reference data shared by every user.
2. **User truth** belongs to Tradebit. Cash, buying power, positions, orders, watchlists, and alerts are scoped to the current user and are never derived from a shared Alpaca brokerage account.

This boundary is the most important design decision in the project. It keeps the market integration replaceable and prevents a user's portfolio state from being accidentally coupled to provider credentials or another user's session.

### 1. App Router for route-level composition

Next.js App Router provides the page and API boundaries in one codebase. Each primary journey has a route of its own:

- `/` is the account overview and discovery entry point.
- `/markets` is the broader market browser.
- `/watchlist` is the saved-symbol workflow.
- `/portfolio` is the account and holdings workflow.
- `/symbol/[symbol]` is the focused research and order workspace.

The shared `TradingShell` owns navigation, search, account context, responsive chrome, and global interaction patterns. Page components own the content hierarchy for their journey. This prevents the dashboard from becoming one large conditional component and makes it possible to evolve each workflow independently.

### 2. A server-side boundary around Alpaca

The browser never receives Alpaca credentials and never calls Alpaca directly. The Next.js API routes act as a backend-for-frontend (BFF):

```text
Browser component
  -> Tradebit route handler
  -> server-only Alpaca adapter
  -> normalized Tradebit response
  -> component state
```

`lib/alpaca.ts` owns provider authentication, request headers, environment configuration, and response normalization. The route handlers expose application-oriented endpoints such as `/api/market/snapshots` and `/api/market/bars` rather than leaking provider-specific request shapes into components. This gives the frontend a stable contract and leaves room to change data providers without rewriting the UI.

### 3. REST for an initial truth, streaming for freshness

The market-data flow intentionally combines two transport strategies:

- `/api/market/snapshots` provides the initial state and a periodic recovery path.
- `/api/market/bars` provides historical chart data.
- `/api/market/stream` exposes server-sent events to the browser.
- `lib/alpaca-stream.ts` maintains the server-side WebSocket connection to Alpaca.

The browser uses `useMarketData` to load a snapshot, open an `EventSource`, merge normalized quote updates, and poll periodically as a fallback. The server translates Alpaca's WebSocket events into a one-way SSE stream because this product needs server-to-browser updates; the browser does not need to send arbitrary socket messages back to the market provider.

This gives the UI a fast first render, a simple browser API, and a recovery path when the stream is delayed or unavailable. Connection state is explicit (`loading`, `live`, `degraded`, or `offline`) so the product can communicate the quality of its data rather than silently showing stale numbers.

### 4. Normalized domain models instead of provider-shaped UI

The market catalog and Alpaca adapter translate external responses into app-owned models such as `Stock`, `MarketSnapshot`, and historical bar series. Components consume fields that match the product language—symbol, company, price, movement, range, and updated time—instead of knowing how Alpaca represents a quote.

This is an adapter pattern with a practical benefit: the chart, market table, carousel, and symbol workspace all share the same data vocabulary. Curated catalog metadata provides deterministic company names, sectors, brand marks, and company profiles; financial values remain provider-owned and are not replaced with synthetic series when a response is incomplete.

### 5. Authentication and user data are isolated behind a server-side identity seam

The login and signup routes establish an authenticated session before a user-owned resource can be read or changed. API routes verify the HTTP-only `tradebit_user_session` cookie on the server, call `getRequiredUserId()`, and then read or mutate only that user's record. No client request is allowed to choose a `userId` for an account, order, position, or watchlist operation.

`lib/user-store.ts` is deliberately repository-like: route handlers ask for a user or perform an update without knowing whether the backing store is a JSON file, a database, or another persistence system. When `DATABASE_URL` is present, the adapter selects `lib/neon-user-store.ts`, creates the required tables and indexes idempotently, and executes user mutations inside a PostgreSQL transaction. Without that variable, local development selects `lib/user-store-local.ts` and serializes `.data/tradebit-users.json` writes through a queue. This keeps the local setup lightweight while preventing the deployed app from relying on an ephemeral serverless filesystem.

The production schema intentionally keeps the application ledger in a `state JSONB` column while indexing identity and session fields relationally. This is a pragmatic migration boundary for the current take-home: routes keep their stable domain contract, account/order/watchlist changes commit atomically, and future iterations can normalize high-volume order and audit tables without rewriting the frontend. Neon is the database; Prisma was not added because an ORM would introduce another abstraction without solving persistence and would be disproportionate to this bounded repository seam.

### 6. Orders use one mutation boundary

The order route treats a paper trade as one user-state operation. It validates the input, obtains a provider quote as a reference price, applies the risk policy, updates cash and positions, creates the order record, recalculates account totals, and returns the resulting state.

The mutation happens inside `updateUser()` so the following records cannot drift apart during a normal order flow:

```text
order request
  -> input and symbol validation
  -> buying-power / ownership / limit checks
  -> cash + position update
  -> filled order record
  -> account recalculation
  -> response with updated account and order
```

Alpaca is used here only to obtain a market reference for the paper fill. The resulting order and account state remain in Tradebit. This is intentional: the take-home product demonstrates a user-owned paper ledger without pretending to be a brokerage execution system.

### 7. Local component state, derived state, and reusable primitives

The UI keeps state close to the interaction that owns it:

- search, filters, selected range, chart mode, order form values, and modal visibility stay in the relevant client component;
- market snapshots are shared through the `useMarketData` hook for a page's subscribed symbols;
- values such as estimated notional, gain/loss, filtered rows, and category membership are derived with memoized calculations rather than duplicated as writable state;
- `ui.tsx` provides shared visual primitives for logos, icons, sparklines, area charts, candles, volume, and status indicators.

This keeps the state graph small and makes interactions predictable. The shared shell and route-level pages provide composition; the primitives provide visual consistency without forcing every feature into a single generic dashboard component.

### 8. Progressive disclosure for a trading workflow

The overview is designed for orientation: account summary, a compact market carousel, category sections, and a small set of suggested next actions. Selecting a symbol moves the user into a denser workspace with historical context, company facts, chart controls, alert creation, position context, and the order ticket.

This hierarchy is deliberate. Research and execution controls are available where they are useful, but they do not compete with the account overview. The same symbol context is carried into the detail route so the transition from discovery to decision is direct.

### 9. Failure states are part of the interface contract

The product treats failure as a state to design, not only an exception to log:

- `app/error.tsx` provides route-level recovery.
- `app/global-error.tsx` covers failures outside a route boundary.
- `components/error-boundary.tsx` protects interactive component trees.
- API routes return explicit error responses and user-facing recovery messages.
- The market hook exposes degraded and offline states when streaming or snapshots fail.
- Loading, empty, stale-data, validation, and unavailable-quote states are represented in the UI.

This makes the application safer to use and easier to debug. A provider outage should not turn into a blank page, and a rejected order should explain what the user can change.

### 10. Visual consistency is implemented as a system

The interface uses a small set of CSS tokens for workspace surfaces, ink, muted text, borders, the single brand accent, and semantic gain/loss states. Reusable controls, typography, spacing, focus treatment, responsive layout rules, reduced-motion behavior, and semantic links/buttons are defined in the shared component and stylesheet layers.

The restrained palette is intentional for a financial product: color communicates state and action, rather than decorating every surface. The UI avoids gradients, uses data-driven color only where it carries meaning, and keeps dense information legible at normal zoom.

## Request and data-flow map

### Market discovery and detail

```text
Overview / Markets / Watchlist
  -> useMarketData(symbols)
  -> GET /api/market/snapshots
  -> GET /api/market/stream (SSE)
  -> Alpaca data API + Alpaca WebSocket (server only)
  -> normalized snapshots merged into client state

Symbol workspace
  -> GET /api/market/bars?symbol=...
  -> GET /api/market/assets/[symbol]
  -> GET /api/trading/positions?symbol=...
  -> GET /api/user/alerts
  -> chart, company context, position context, and order ticket
```

### User-owned workflows

```text
Browser action
  -> API route resolves the HTTP-only session
  -> user-store reads the current user's record
  -> validation and policy checks
  -> serialized user update
  -> normalized response containing authoritative updated state
  -> UI refreshes the affected surface
```

The same pattern is used for watchlist updates, price alerts, account data, positions, and order history. Watchlist writes remain optimistic only until the server response arrives, then reconcile to the returned symbols. Paper-order responses include the authoritative account and positions produced by the same mutation, so the ticket does not reconstruct balances locally. A small browser event bridge refreshes mounted shell metadata after user-owned mutations, while a `401` invalidates the client session. Market data may be shared; user mutations never are.

## Patterns used

| Pattern | Where it appears | Why it matters |
| --- | --- | --- |
| Backend-for-frontend | `app/api/*` | Gives the UI stable, product-specific contracts and protects provider credentials. |
| Adapter and normalization | `lib/alpaca.ts`, `lib/market-catalog.ts` | Prevents Alpaca response shapes from leaking into presentation code. |
| Server-only modules | `lib/alpaca.ts`, `lib/alpaca-stream.ts`, `lib/user-store.ts` | Makes credential and filesystem boundaries explicit. |
| Repository-like persistence seam | `lib/user-store.ts` | Keeps route handlers independent from the current local storage implementation. |
| Query/command separation | GET routes for reads; POST/PUT/DELETE routes for mutations | Makes cacheability, validation, and side effects easier to reason about. |
| Single-writer mutation queue | `withStore()` | Avoids overlapping local read-modify-write operations in one process. |
| Policy object / fail-closed guardrails | `lib/trading-risk.ts` plus order-route validation | Keeps financial protection rules explicit, testable, and separate from transport code. |
| Authentication/session boundary | `lib/auth-crypto.ts`, `lib/user-session.ts`, `app/api/auth/*` | Keeps credential verification and user resolution on the server while preserving a clear replacement point for a managed identity provider. |
| Allowlist and parser boundary | `lib/market-catalog.ts`, `lib/http.ts` | Converts untrusted route input into a small accepted domain before it reaches providers or persistence. |
| Idempotent command | `Idempotency-Key` on order creation | Makes browser retries and double-clicks safe for a state-changing operation. |
| Rate limiter | `checkRateLimit()` in `lib/http.ts` | Applies a small abuse-control policy without coupling route handlers to a specific infrastructure vendor. |
| Optimistic UI with rollback | Watchlist interactions in `market-table.tsx` and `symbol-workspace.tsx` | Keeps interactions fast while restoring truth when the server rejects a mutation. |
| Error boundary hierarchy | App, global, and symbol-workspace boundaries | Contains failures at the smallest useful surface and gives the user a recovery action. |
| Derived state | Market filters, order estimates, account totals, chart metadata | Reduces contradictory sources of truth in interactive screens. |
| Progressive disclosure | Overview -> market category -> symbol workspace -> order confirmation | Matches information density to the user's decision stage. |
| Graceful degradation | Snapshot polling, stream status, error boundaries, recovery actions | Keeps the product useful when a dependency is slow or unavailable. |
| Design tokens and primitives | `globals.css`, `components/ui.tsx` | Keeps typography, spacing, state colors, and controls consistent across routes. |

## Technology choices and trade-offs

| Choice | Decision | Trade-off |
| --- | --- | --- |
| Next.js App Router | Use route-level pages and colocated route handlers. | Couples the web UI and BFF deployment, but keeps the take-home easy to run and the boundary visible. |
| TypeScript | Type domain models, route payloads, hook state, and component props. | Some provider data still needs runtime validation before becoming trusted application data. |
| Server-sent events | Bridge server-side Alpaca updates to browser clients. | SSE is one-way, which is sufficient here; a collaborative or bidirectional product would need WebSockets. |
| REST plus streaming | Use REST for initial/recovery state and a stream for quote freshness. | Two paths must be kept consistent, but the result is more resilient than relying on a socket alone. |
| CSS tokens and custom primitives | Keep the visual system in the repository rather than adopting a large UI kit. | This gives precise product control, but the team owns component accessibility and consistency. |
| Neon repository adapter | Use managed PostgreSQL with Vercel environment injection, transactional updates, and row locking while preserving the application-owned repository contract. | The current JSONB state column is optimized for a bounded evaluation; high-scale analytics and audit history should later use dedicated relational tables. |
| Local JSON fallback | Keep first-run development possible without provisioning a database; serialized writes make the fallback predictable. | It is single-process storage and must not be used as the production deployment database. |
| Provider reference pricing | Use Alpaca market data to price paper fills without sending brokerage orders. | It is not a real execution model; production trading would require broker integration, order lifecycle events, and reconciliation. |

## Production evolution

The current implementation intentionally makes the seams visible. Before treating it as a production financial application, I would make the following changes:

1. Add a verified authentication provider or extend the Neon-backed identity layer with email verification, session/device management, recovery, and MFA or passkeys.
2. Evolve the Neon JSONB ledger into dedicated relational tables for orders, positions, watchlists, alerts, and append-only audit history, using versioned migrations and stronger database constraints.
3. Move the Alpaca stream into a shared market-data worker or pub/sub layer so multiple application instances do not each maintain independent provider connections.
4. Add runtime schema validation for every external payload and request body, with generated API contracts or OpenAPI documentation where the API surface expands.
5. Move rate limits and idempotency records to durable shared infrastructure, then add structured audit events, provider reconciliation, and explicit order lifecycle states before supporting anything beyond paper execution.
6. Add automated unit tests for risk rules and account calculations, route integration tests for user isolation, Playwright flow tests, accessibility checks, and visual regression coverage for the dense trading surfaces.
7. Add structured logs and metrics for stream health, provider latency, rejected orders, stale snapshots, and error-boundary recoveries.
8. Introduce a query/cache layer such as SWR or React Query only when the number of independently refreshed resources justifies the additional client cache complexity.

These are follow-up decisions, not claims that the local development fallback is production-ready.

## Verification approach

The verification strategy follows the most important user journeys and security boundaries rather than only checking that pages render:

- TypeScript and production build checks catch route, prop, and server/client boundary regressions.
- Market-data checks cover initial snapshots, stream connection state, quote merging, fallback polling, and recovery.
- User-isolation checks confirm that one browser session cannot read or mutate another user's balance, watchlist, positions, alerts, or order history.
- Trading checks cover quantity limits, notional limits, buying-power reserve, sell ownership, limit-price deviation, and unavailable quotes.
- Security checks cover session-cookie attributes, credential exclusion from client code, same-origin rejection for mutations, unsupported-symbol rejection, body-size/content-type validation, generic provider failures, rate limiting, and order idempotency.
- Interaction checks cover keyboard access, focus states, reduced motion, responsive navigation, chart controls, and recovery actions.

The repository currently relies on the manual checklist below for these flows; the production-evolution section identifies the automated coverage I would add next. In this audit, `npx.cmd tsc --noEmit`, `npm.cmd run build`, and `npm.cmd audit --omit=dev --audit-level=high` pass with no reported high-severity production vulnerabilities. Runtime smoke checks also confirmed security headers, same-origin mutation rejection, and invalid-symbol rejection against the local server.

## Requirements

- Node.js 20 or newer
- npm
- Alpaca market-data credentials
- Network access to Alpaca's data API and WebSocket stream

## Configuration

The application reads Alpaca configuration on the server. The browser never receives these values.

### 1. Install the prerequisites

On a new computer, install:

- [Node.js 20 or newer](https://nodejs.org/en/download)
- [Git](https://git-scm.com/downloads)

Open a new terminal and confirm that both tools are available:

```powershell
node --version
npm --version
git --version
```

### 2. Clone the repository and open its directory

Clone the project wherever you keep development work, then change into the directory created by Git:

```powershell
git clone https://github.com/shaneyoungk/tradebit.git
cd tradebit
```

If the repository has already been downloaded, open a terminal in that project folder or use its local path. For example, on Windows:

```powershell
cd "C:\path\to\tradebit"
```

On macOS or Linux:

```bash
cd /path/to/tradebit
```

You are in the correct directory when these project files are present:

```powershell
Get-ChildItem package.json, .env.example
```

On macOS or Linux, use:

```bash
ls package.json .env.example
```

### 3. Create `.env.local`

The recommended option is to copy the committed template:

```powershell
Copy-Item .env.example .env.local
```

If you prefer to create the file manually, create a new file named exactly `.env.local` in the project root—the same folder that contains `package.json`—then open it in your editor:

```powershell
New-Item -ItemType File -Path .env.local
notepad .env.local
```

Do not create `.env.local` inside `app/`, `components/`, or `lib/`. Next.js loads it from the project root, and the `.gitignore` rule prevents it from being committed.

### 4. Configure persistence with Neon (optional locally, required for deployment)

The deployed Vercel project uses a dedicated Neon PostgreSQL database. Neon is provisioned through the [Vercel Marketplace integration](https://vercel.com/marketplace/neon), which injects `DATABASE_URL` into the project environments. Vercel is only the hosting layer: the application connects to Neon through a normal PostgreSQL URL, so the same production adapter can run from a local Node process without Vercel CLI, `.vercel`, or Vercel environment configuration.

For a local-only run, leave `DATABASE_URL` commented in `.env.local` and the app uses the ignored `.data/` development fallback. For the same durable persistence behavior as production, create your own free Neon project from the [Neon console](https://console.neon.tech/), create a database, and copy its pooled connection string. Do not use Tradebit's production connection string or another application's database.

Add your own Neon connection string manually to `.env.local`:

```env
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
```

Never commit this value. It is a database credential.

When `DATABASE_URL` is present, the first authenticated request creates the required `tradebit_users` and `tradebit_sessions` tables and indexes automatically. The same `lib/neon-user-store.ts` adapter is then used locally and in deployment. Each developer should use a separate Neon database so local accounts, balances, watchlists, and paper orders cannot mix with anyone else's data.

If you are deploying your own copy on Vercel, install Neon from the Vercel project dashboard, connect it to the project, and select the free plan if appropriate for your test deployment. The integration injects the same `DATABASE_URL`; no Vercel-specific code path is required.

### 5. Create Alpaca paper-trading credentials

Use the official [Alpaca authentication guide](https://docs.alpaca.markets/us/v1.1/docs/authentication-1), [paper-trading documentation](https://docs.alpaca.markets/us/docs/paper-trading), and [Alpaca dashboard](https://app.alpaca.markets/). Create or select a paper-trading account, then generate a paper API key pair from the dashboard. Paper credentials are different from live-trading credentials and must be used with the paper endpoint.

Tradebit uses Alpaca's market-data services for stock snapshots, historical bars, and the WebSocket quote stream. The relevant API references are the [historical market-data API](https://docs.alpaca.markets/us/docs/historical-api) and [real-time stock data stream](https://docs.alpaca.markets/us/docs/real-time-stock-pricing-data).

### 6. Add the values to `.env.local`

Replace the placeholders with the paper credentials created in the previous step:

```env
ALPACA_API_KEY=your_key_here
ALPACA_API_SECRET=your_secret_here
ALPACA_TRADING_URL=https://paper-api.alpaca.markets/v2
ALPACA_DATA_URL=https://data.alpaca.markets
ALPACA_DATA_FEED=iex
```

The keys used during the original local test run are intentionally not included in this repository. Even if keys are disposable, one-time, or limited to paper trading, they still grant access to an Alpaca account and can be copied, abused, or flagged by secret scanners. Keep them in your untracked `.env.local` only. If a key has been pasted into chat, a screenshot, a public issue, or a repository, revoke it and create a replacement in Alpaca before continuing.

The legacy `alpaca.md` file is ignored by Git and is not read by the application; it may contain local connection notes, so it should remain outside commits. Password hashing uses a per-user random salt, and production user/session data is stored through the Neon-backed repository adapter.

## Run locally

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Create an optimized production build:

```powershell
npm run build
```

Start the production server after building:

```powershell
npm run start
```

## Verification checklist

Before handing off a change, verify:

- [ ] `npx tsc --noEmit` passes.
- [ ] `npm run build` passes.
- [ ] `npm audit --omit=dev --audit-level=high` reports no high-severity production dependency vulnerabilities.
- [ ] Signup creates a persistent user session; login restores it; logout revokes it and protected APIs return `401` afterward.
- [ ] Expired sessions redirect from mounted screens and do not leave stale user-owned actions active.
- [ ] The Overview page loads without a route or component error.
- [ ] Market cards and market-table rows open the expected symbol workspace.
- [ ] Quote status recovers gracefully when the market stream is unavailable.
- [ ] Watchlist changes survive a page refresh for the same browser session.
- [ ] A buy order changes only the current user's cash, positions, and history.
- [ ] A sell order cannot exceed the current user's holdings.
- [ ] Invalid quantities, unavailable quotes, reserve violations, and limit deviations show a specific recovery message.
- [ ] Malformed, oversized, non-JSON, cross-origin, and unsupported-symbol requests fail with stable safe errors.
- [ ] Retrying an order with the same `Idempotency-Key` does not create a second order.
- [ ] Security headers are present and no Alpaca credential appears in browser-visible responses or client bundles.
- [ ] Chart controls work with pointer and keyboard input.
- [ ] Layouts remain usable at desktop, tablet, and mobile widths.
- [ ] `prefers-reduced-motion` does not prevent access to content or actions.
- [ ] No Alpaca credential is sent to the browser or committed to the repository.

## AI-assisted development setup

The repository includes the AI workflow requested by the take-home brief:

- `AGENTS.md` contains project-level agent rules.
- `.agents/skills/` contains the committed interface, accessibility, color, layout, motion, typography, UI, writing, and engineering guidance used during development.
- `skills-lock.json` records the source commit and integrity metadata for the installed skills.

When extending the app, keep the same workflow: read the relevant skill before changing a surface, preserve the product vocabulary, make states and recovery paths explicit, and verify the result with the TypeScript check and production build.

## Known boundaries

- This is a paper-trading application. It does not place real brokerage orders.
- Local login/signup and server-side session authorization are implemented. Production persistence uses Neon; email verification, recovery, MFA/passkeys, and device/session management remain deployment hardening requirements.
- The local JSON user store is suitable for a take-home or single-process development environment, not multi-instance production traffic. Vercel deployments use Neon instead.
- Rate limiting is process-local and idempotency state is stored with the local user record. Multi-instance production needs shared durable infrastructure.
- The current CSP allows inline styles/scripts required by the present Next.js development surface. A stricter production policy should move to nonces or hashes and remove development-only allowances.
- The order idempotency implementation treats the key as the retry identity; production should persist and compare a request fingerprint so the same key cannot be reused with a different payload.
- External security review, dependency scanning, penetration testing, and automated route/authorization tests remain production follow-up work.
- News is intentionally not linked until there is a genuine news data source and a defined product contract; the overview routes users to their watchlist instead of implying a non-functional feed.
- Company logos use curated brand mappings with a safe fallback when an external logo asset is unavailable.

## Latest engineering decisions

The latest product pass keeps the information architecture intentionally narrow: one sticky sidebar on desktop, an icon rail at tablet widths, and four bottom tabs on mobile. The shell owns route-aware active navigation, the masked account label, the market-status chip, the command palette, degraded-data retry banner, and the single paper-mode indicator. Pages do not recreate those concerns, which prevents conflicting status pills and duplicate active states.

The overview is a decision surface, not a wall of widgets. It presents four account KPIs, then an account-owned equity curve, top holdings, recent activity, the current user's watchlist, and deduplicated market modules. The watchlist strip reads `/api/user/watchlist`; it never falls back to a fabricated list. Empty, loading, unavailable, and retry states are explicit.

The market table is built for a one-click trade path. Rows remain navigable as a whole, while Buy is always available and Sell appears only for symbols held by the current account. Watchlist writes are optimistic with rollback on failure. Movers use a positive/negative threshold of 0.5%, and the home modules deduplicate symbols so one asset does not masquerade as multiple signals.

Numbers have one presentation boundary in `lib/formatters.ts`. `formatCurrency`, `formatPct`, `formatChange`, `formatQty`, and `formatCompact` handle invalid values, tabular numerals, true minus signs, zero-without-arrow behavior, and exactly one currency symbol. Buying power is selected by `getBuyingPower(cash)` and is therefore cash less the shared five-percent reserve everywhere: overview, portfolio, ticket, and order validation. Position P/L and open-order counts also have shared selectors rather than page-specific interpretations.

The symbol workspace is a compact research-and-execution surface. It keeps the chart and ticket visible together, uses ET labels, includes explicit current-price and limit-price lines, provides candles/line controls, volume and moving-average toggles, hover OHLC, zoom/pan, stepper sizing, presets, side-specific copy, review confirmation, keyboard shortcuts, price alerts, and an account-owned position card. Market orders use the quote reference; limit orders validate the entered price against the same reference before the local paper fill is recorded.

The service boundary is deliberate. Alpaca is called only from server routes for market snapshots, historical bars, and the read-only quote stream. Balances, positions, orders, watchlist entries, alerts, and equity history are persisted in the current user's namespace in `lib/user-store.ts`. The browser cannot provide an account identifier, Alpaca secret, or provider URL. API routes validate origin, body size, JSON shape, supported symbols, rate limits, ownership, reserve policy, notional limits, and idempotency before mutating user state.

Error handling follows the same boundary: route-level `ErrorBoundary` wrappers recover client rendering, `app/error.tsx` handles route failures, API errors are normalized into safe messages, and each data surface has loading, empty, unavailable, and retryable states. Sensitive provider details remain server-side; the healthy UI only exposes a small status dot, while degraded data becomes an inline retry message.

### Verification evidence for this pass

- `npx tsc --noEmit` passes.
- `npm run lint` passes with no errors.
- `npm run test:unit` passes for the shared formatter contract.
- `npm run build` passes and generates the Overview, Markets, Watchlist, Portfolio, Orders, Trade history, Deposits, Settings, Help, and Symbol routes.
- Local route checks returned HTTP 200 for `/`, `/markets`, `/watchlist`, `/symbol/NVDA`, `/portfolio`, `/orders`, `/trade-history`, and `/deposits`.
- No client component reads Alpaca credentials; the only provider configuration boundary remains server-side.

## License

This project is an evaluation and product-development workspace. Add a project-specific license before external distribution.
