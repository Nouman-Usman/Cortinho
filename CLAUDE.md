
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Cortinho.com** (internal name: `tcg-vault-v4`) is a full-stack web app for personal trading card collection management. Users can:

- Add cards via AI image scanning (Gemini 2.5 Flash)
- Track card values over time with price history
- Manage sealed products (booster boxes, slabs, etc.)
- Log buy/sell/trade transactions
- Import collections via CSV
- View portfolio analytics and price trends

The app supports Pokémon, Soccer, Basketball, American Football, and generic "Other" categories. Target launch date: August 1st, 2026. In "founding friends" pre-launch phase. Operated under Donkey Power Holding. Live domains: cortinho.com, cortinho.manus.space.

## Commands

All commands run from the project root (`tcg-vault-v4/`).

**Development server:**
```bash
npm run dev  # or: pnpm dev
# Starts Vite dev server (client) + Express (server) in watch mode
# Client: http://localhost:5173, Server: http://localhost:3000
# Proxies /api to Express via vite.config.ts
```

**Build:**
```bash
npm run build  # or: pnpm build
# Builds client (Vite) to dist/public
# Bundles server (Express + tRPC) with esbuild to dist/index.js
# Requires NODE_ENV=production for optimal output
```

**Start production server:**
```bash
npm run start  # or: pnpm start
# NODE_ENV=production node dist/index.js
# Requires prior build step
```

**Type check:**
```bash
npm run check  # or: pnpm check
# Runs tsc --noEmit on both client and server
# No output = all types are correct
```

**Format:**
```bash
npm run format  # or: pnpm format
# Runs prettier --write on entire project
```

**Tests:**
```bash
npm run test  # or: pnpm test
# Runs vitest (67 tests, should all pass)
# Tests are colocated: server/**/*.test.ts, server/**/*.spec.ts
```

**Database:**
```bash
npm run db:push  # or: pnpm db:push
# Runs drizzle-kit generate && drizzle-kit migrate
# Requires DATABASE_URL environment variable
# Creates migrations from drizzle/schema.ts
```

## Architecture

### High-Level Structure

```
tcg-vault-v4/
├── client/             # React 19 + Vite frontend
│   └── src/
│       ├── pages/      # Route components (CollectionPage, CardFormPage, etc.)
│       ├── components/ # Reusable UI (CardGrid, AppLayout, ui/* for Radix)
│       ├── contexts/   # CurrencyContext, ThemeContext
│       ├── lib/        # trpc.ts (client setup), utils.ts
│       └── _core/      # useAuth hook
├── server/             # Express + tRPC backend
│   ├── _core/          # OAuth, JWT, context, LLM, storage
│   ├── cardRouter.ts   # Card tRPC procedures (939 lines)
│   ├── sealedRouter.ts # Sealed product procedures
│   ├── db.ts           # Drizzle ORM init
│   ├── pokemonDb.ts    # Pokémon dataset loader + lookup
│   └── *.test.ts       # Unit tests
├── drizzle/            # Database schema + migrations
│   └── schema.ts       # Single source of truth (users, cards, transactions, etc.)
└── shared/             # Types and constants used by both layers
    ├── types.ts        # Domain types, enums, category constants
    └── const.ts        # Shared constants (cookie name, etc.)
```

### Request Flow (tRPC)

Every authenticated API call:

1. **Client** calls `trpc.<router>.<procedure>()` (React Query hook or mutation)
2. **tRPC client** (lib/trpc.ts) serializes with superjson, sends `/api/trpc/*` request
3. **Express** routes to tRPC middleware (server/_core/trpc.ts)
4. **Context factory** (server/_core/context.ts) authenticates via JWT cookie, returns `ctx.user`
5. **protectedProcedure** checks auth; throws UNAUTHORIZED if missing
6. **Procedure handler** executes business logic, returns result
7. **tRPC** serializes result with superjson, sends HTTP response
8. **React Query** caches and re-renders

### Frontend (Client)

- **Framework:** React 19 + Wouter (lightweight routing, no React Router)
- **Build:** Vite 7 with HMR
- **Styling:** Tailwind CSS 4 + Radix UI components (headless)
- **State:** TanStack Query 5 (server state), React Context (currency, theme)
- **Forms:** React Hook Form + Zod validation
- **Charts:** Recharts (price history, portfolio trends)
- **Animation:** Framer Motion
- **Icons:** Lucide React

Key pages: LandingPage, DashboardPage, CollectionPage, CardFormPage, CardDetailPage, TransactionsPage, ImportPage, AccountPage.

### Backend (Server)

- **Runtime:** Node.js 22 + Express 4
- **API:** tRPC 11 (end-to-end type-safe RPC)
- **ORM:** Drizzle ORM 0.44 (MySQL2 driver)
- **Authentication:** Manus OAuth 2.0 + HS256 JWT cookies (1-year expiry)
- **AI/Vision:** Manus Forge (Gemini 2.5 Flash) for card scanning
- **Storage:** Manus Storage Proxy (S3-backed image upload)
- **External APIs:** PriceCharting (market prices), PSA public API (cert verification)
- **Data enrichment:** Pokémon TCG dataset (local JSON files in production CDN)

### Database Schema

6 tables:

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `users` | Authenticated users | openId, name, email, role (admin/user), currency |
| `cards` | Trading cards | userId, name, category, status, currentValue, imageUrl, isGraded, gradeCompany, gradeValue, certNumber |
| `transactions` | Buy/sell/trade history | userId, cardId (nullable), type, price, counterparty, platform, transactionDate |
| `price_history` | Card value snapshots | cardId, userId, value, source, recordedAt |
| `sealed_products` | Sealed inventory | userId, name, productType, quantity, currentValue, imageUrl, status |
| `sealed_price_history` | Sealed value snapshots | sealedProductId, userId, value, recordedAt |

(Plus `psa_cert_cache` for cached PSA API responses.)

## Key Development Notes

### Authentication & Authorization

- All users authenticate via Manus OAuth 2.0. No username/password.
- Session stored in httpOnly cookie with HS256 JWT (signed with NODE_API_KEY secret).
- **Safari ITP workaround:** After OAuth callback, a two-step flow (`/auth/complete?t=...`) sets the session cookie in a same-origin context Safari trusts.
- **Admin role:** One user (identified by `OWNER_OPEN_ID` env var) is auto-promoted to admin on every login. Only admin can use `notifyOwner` API.

### Card Scanning Flow

1. User selects image (front + optional back)
2. Client sends base64 to `cards.scanCard` → Gemini 2.5 Flash
3. AI returns JSON (name, set, number, grade, etc.)
4. For Pokémon cards: client calls `cards.pokemon.lookup` to enrich with official dataset
5. User reviews in draft form, corrects fields, selects acquisition method
6. On save: `cards.uploadImage` → `cards.upsert` → `cards.transactions.upsert`

### Image Storage

- Images uploaded as base64 via `cards.uploadImage` tRPC call
- Server decodes base64, calls `storagePut()` (Manus Storage Proxy)
- Proxy stores in S3, returns public URL
- Both front and back images supported; flip animation on Card Detail page

### Environment Variables

Required for dev/production (`.env` or `.env.local`):

```
DATABASE_URL=mysql://user:pass@host/dbname
NODE_API_KEY=secret_key_for_jwt
OAUTH_SERVER_URL=https://...
OWNER_OPEN_ID=manus_user_id_for_admin
BUILT_IN_FORGE_API_URL=https://...  # Manus Forge API (LLM + storage)
PRICECHARTING_TOKEN=...  # Market data (currently hardcoded in cardRouter.ts line 507)
```

### Known Issues & Technical Debt

1. **PriceCharting token hardcoded** — Token is embedded in server/cardRouter.ts line 507. Should be env var.
2. **Pokémon data not in git** — Files `server/data/pokemon_index.json` (~6MB) and `pokemon_sets.json` (~74KB) are gitignored. Production falls back to CloudFront CDN URL (hardcoded in pokemonDb.ts).
3. **In-memory OAuth token store** — Safari two-step tokens stored in JS Map (server/_core/oauth.ts). Expires in 5 min, cleared on restart. Not suitable for multi-instance deployments.
4. **No rate limiting** — AI scan endpoint (calls Gemini) has no rate limit; could be expensive if abused.
5. **PSA cert cache never evicted** — psa_cert_cache table grows indefinitely. No TTL or cleanup job.
6. **Currency is display-only** — Preference changes symbol/formatting but does **not** convert values. All values stored as raw numbers.
7. **SetsPage.tsx is unreachable** — Dead code; removed from nav in Round 42 but file still exists.
8. **wouter is patched** — Local patch applied (`patches/wouter@3.7.1.patch`). Reason not documented.
9. **Git remote diverged** — S3-backed remote was rewritten with git-filter-repo to remove large data files. Checkpoint save tool cannot push. Round 48 changes (Aug 1 launch, Donkey Power footer) live in dev but not published to cortinho.com.

### Testing

- **Framework:** Vitest 2.1
- **Coverage:** 67 tests, all passing
- **Location:** server/**/*.test.ts
- **Run:** `npm run test` (runs with NODE environment, no browser)
- **Scope:** Unit tests only; no e2e tests yet

Key test files:
- `server/cards.test.ts` — Card CRUD, AI scan, duplicate detection
- `server/acquisition.test.ts` — Transaction creation
- `server/features.test.ts` — Feature flags (unused)
- `server/auth.logout.test.ts` — Logout flow

### Development Tips

- **Hot reload:** Both client and server restart on file changes in dev mode.
- **Type safety:** tRPC ensures full type checking between client and server. If you change a server procedure signature, TypeScript errors appear immediately on the client.
- **Database migrations:** Always run `npm run db:push` after changing `drizzle/schema.ts` to generate and apply migrations.
- **Styling:** Use Tailwind utility classes + Radix UI primitives. Do not add custom CSS unless necessary.
- **Form validation:** Use Zod schemas from `shared/types.ts` or define new ones. React Hook Form handles client-side binding.
- **Error handling:** Use `TRPCError` from server; client catches via React Query error handler.
- **Superjson:** tRPC automatically serializes Date, BigInt, etc. via superjson. No manual JSON.stringify needed for complex types.

### Currency Handling

`CurrencyContext` (client/src/contexts/CurrencyContext.tsx) provides:

```typescript
const { currency, setCurrency, formatCurrency } = useCurrency()
formatCurrency(12.99)  // Formats with symbol, locale, decimals
```

User preference stored in `users.currency` table. Changed on Account page, applied globally.

### Transactions & Sell/Trade

When a card is added with acquisition method (Bought, Pulled, Trade, Gift), a `transaction` record is created automatically. The `cards.transactions.upsert` endpoint handles this. Later, the `/sell-trade` page lets users log sales/trades, updating card status and creating transaction records.

### Sealed Products

Parallel domain to cards:
- Table: `sealed_products` + `sealed_price_history`
- Routes: `/sealed/new`, `/sealed/:id/edit`, `/sealed/:id` (detail)
- Appear in Collection page when "Sealed" filter is active
- Integrated into collection summary bar value breakdown

## Incoming Developer Checklist

When starting work on this codebase:

1. **Install dependencies:** `pnpm install`
2. **Set up `.env.local`:** Copy example above, fill in actual secrets (ask team for DB_URL, API keys)
3. **Download Pokémon data:** Either sync from S3 or run `npm run dev` (will warn if missing)
4. **Check types:** `npm run check` (should pass)
5. **Run tests:** `npm run test` (67 tests should pass)
6. **Start dev server:** `npm run dev`
7. **Open browser:** http://localhost:5173
8. **Sign in:** Via Manus OAuth (will redirect to login portal)

Common first tasks:
- Adding a new card field? Update `drizzle/schema.ts`, run `npm run db:push`, add form field to `CardFormPage.tsx` and Zod schema.
- New page? Add file to `client/src/pages/`, define route in `App.tsx`, add navigation in `AppLayout.tsx`.
- New API endpoint? Add procedure to `server/cardRouter.ts` or new router file, export from `server/routers.ts`, call from client with `trpc.xxx.yyy()`.
- Bug fix? Check if test exists in server/*.test.ts; if not, add one before fixing.
