# Cortinho.com — Enterprise Stack Plan

## Confirmed Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Web Frontend** | Next.js 15 + TypeScript | App Router, SSR/SSG where applicable |
| **Web Styling** | Tailwind CSS + shadcn/ui | Radix UI primitives, keep existing component library |
| **Web Data Fetching** | TanStack Query (React Query) | Client-side caching, mutations, background refetch |
| **Mobile** | Expo 52 + React Native | Single codebase iOS + Android |
| **Backend** | NestJS (Node.js + TypeScript) | Modular, decorator-based, enterprise-grade |
| **API Style** | REST (OpenAPI/Swagger) | Recommended over GraphQL for this CRUD-heavy app |
| **Primary DB** | PostgreSQL | via Prisma ORM |
| **Cache** | Redis | via `@nestjs/cache-manager` + `ioredis` |
| **Auth** | `@nestjs/passport` + JWT | Google + Apple OAuth, access/refresh token pair |
| **Storage** | Cloudflare R2 | Presigned uploads, replaces Manus proxy |
| **AI/Vision** | Google AI SDK | Gemini 2.5 Flash direct, no proxy |
| **Monorepo** | pnpm workspaces + Turborepo | Shared types/schemas between all apps |
| **Validation** | Zod (shared) + class-validator (NestJS) | Zod in `packages/shared`, class-validator in NestJS DTOs |
| **Testing** | Jest (NestJS) + Vitest (web) + Maestro (mobile) | Jest ships with NestJS by default |
| **Docs** | Swagger UI (`@nestjs/swagger`) | Auto-generated from NestJS decorators |
| **Logging** | Winston + Pino | NestJS Winston logger |
| **Errors** | Sentry | Web + mobile + server |

**Why REST over GraphQL:** This app is CRUD-heavy with fixed query shapes. GraphQL adds schema complexity without benefit at < 10k users. NestJS generates OpenAPI docs from controllers automatically — Swagger UI is excellent for mobile team consuming the API.

---

## Monorepo Architecture

```
cortinho/
├── apps/
│   ├── web/                          ← Next.js 15 (App Router)
│   │   ├── app/
│   │   │   ├── (public)/             ← Landing page, login (unauthenticated)
│   │   │   │   └── page.tsx          ← LandingPage
│   │   │   ├── (app)/                ← Authenticated shell
│   │   │   │   ├── layout.tsx        ← AppLayout (header + bottom nav)
│   │   │   │   ├── page.tsx          ← Dashboard
│   │   │   │   ├── collection/
│   │   │   │   ├── cards/
│   │   │   │   │   ├── new/
│   │   │   │   │   └── [id]/
│   │   │   │   ├── transactions/
│   │   │   │   ├── wishlist/
│   │   │   │   ├── import/
│   │   │   │   ├── sell-trade/
│   │   │   │   ├── account/
│   │   │   │   └── sealed/
│   │   │   └── api/auth/[...nextauth]/ ← Auth.js route (optional)
│   │   ├── components/                ← Shared UI components
│   │   │   ├── ui/                   ← shadcn/ui (Radix-based, migrate existing)
│   │   │   ├── AppLayout.tsx
│   │   │   └── CardGrid.tsx
│   │   ├── lib/
│   │   │   ├── api-client.ts         ← Axios instance with JWT interceptor
│   │   │   ├── query-client.ts       ← TanStack Query client setup
│   │   │   └── hooks/                ← useCards, useTransactions, etc.
│   │   └── contexts/
│   │       └── CurrencyContext.tsx
│   │
│   ├── mobile/                       ← Expo 52 + React Native
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   └── login.tsx
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx         ← Dashboard
│   │   │   │   ├── collection.tsx
│   │   │   │   ├── wishlist.tsx
│   │   │   │   └── transactions.tsx
│   │   │   ├── cards/
│   │   │   │   ├── [id].tsx
│   │   │   │   └── new.tsx
│   │   │   └── account.tsx
│   │   ├── components/               ← RN-specific components
│   │   └── lib/
│   │       ├── api-client.ts         ← Axios + secure token storage
│   │       └── hooks/                ← Same hook signatures as web (different Axios base)
│   │
│   └── api/                          ← NestJS REST API
│       └── src/
│           ├── main.ts               ← Bootstrap + Swagger setup
│           ├── app.module.ts         ← Root module
│           ├── modules/
│           │   ├── auth/             ← AuthModule: JWT, Google, Apple OAuth
│           │   ├── cards/            ← CardsModule: CRUD, AI scan, price history
│           │   ├── sealed/           ← SealedModule: sealed products
│           │   ├── transactions/     ← TransactionsModule
│           │   ├── users/            ← UsersModule: profile, currency pref
│           │   ├── pokemon/          ← PokemonModule: dataset lookup
│           │   └── storage/          ← StorageModule: R2 presigned URLs
│           ├── common/
│           │   ├── guards/           ← JwtAuthGuard, RolesGuard
│           │   ├── interceptors/     ← LoggingInterceptor, TransformInterceptor
│           │   ├── decorators/       ← @CurrentUser(), @Roles()
│           │   ├── filters/          ← GlobalExceptionFilter
│           │   └── pipes/            ← ZodValidationPipe (wraps class-validator)
│           └── config/
│               ├── env.ts            ← Zod-validated env via @t3-oss/env-core
│               └── redis.ts          ← Redis connection
│
└── packages/
    ├── shared/                       ← Framework-agnostic types + Zod schemas
    │   ├── types.ts                  ← Enums: CardStatus, CardCategory, TransactionType
    │   ├── schemas.ts                ← Zod schemas (shared between web + mobile + API validation)
    │   └── const.ts                  ← Cookie names, pagination defaults, etc.
    └── db/                           ← Prisma schema + generated client
        ├── schema.prisma
        └── index.ts                  ← re-exports PrismaClient singleton
```

---

## Backend (NestJS) — Detailed Design

### Module Structure

Each module follows NestJS convention: `module.ts`, `controller.ts`, `service.ts`, `dto/`, `entities/`.

**`CardsModule`:**
```
cards/
├── cards.module.ts
├── cards.controller.ts      ← REST endpoints: CRUD, AI scan, price history, CSV import
├── cards.service.ts         ← Business logic
├── pokemon.service.ts       ← Dataset lookup (extracted from service)
├── dto/
│   ├── create-card.dto.ts   ← class-validator + @ApiProperty decorators
│   ├── update-card.dto.ts
│   ├── list-cards.dto.ts    ← query params: page, status, category, search, sort
│   └── scan-card.dto.ts
└── entities/
    └── card.entity.ts       ← Prisma model type wrapper
```

**REST API endpoints (auto-documented via Swagger):**

```
Auth:
  POST   /auth/google                → initiate Google OAuth
  GET    /auth/google/callback        → OAuth callback
  POST   /auth/apple                  → Apple Sign In
  POST   /auth/refresh                → refresh access token
  DELETE /auth/logout                 → invalidate refresh token

Users:
  GET    /users/me                    → current user profile
  PATCH  /users/me/currency           → update currency preference

Cards:
  GET    /cards                       → list (paginated, filtered)
  POST   /cards                       → create card
  GET    /cards/:id                   → get single card
  PATCH  /cards/:id                   → update card
  DELETE /cards/:id                   → delete card
  GET    /cards/stats                 → dashboard aggregates
  POST   /cards/:id/price-history     → log price
  GET    /cards/:id/price-history     → get price history
  POST   /cards/scan                  → AI scan (rate limited: 10/hr/user)
  POST   /cards/upload-url            → get R2 presigned upload URL
  POST   /cards/import                → bulk CSV import
  GET    /cards/portfolio-history     → 90-day portfolio chart data
  GET    /cards/check-duplicate       → duplicate detection query

Pokemon:
  GET    /pokemon/lookup              → lookup by name/number/set
  GET    /pokemon/search              → fuzzy search
  GET    /pokemon/sets                → all sets
  GET    /pokemon/sets/:id/cards      → cards in set

Transactions:
  GET    /transactions                → list (paginated)
  POST   /transactions                → create
  DELETE /transactions/:id            → delete

Sealed:
  GET    /sealed                      → list (paginated, filtered)
  POST   /sealed                      → create
  GET    /sealed/:id                  → get
  PATCH  /sealed/:id                  → update
  DELETE /sealed/:id                  → delete (also deletes R2 object)
  POST   /sealed/:id/price-history    → log price
  GET    /sealed/:id/price-history    → get price history
  GET    /sealed/stats                → sealed aggregate stats

Storage:
  POST   /storage/presign             → get presigned upload URL for R2
```

### Authentication — JWT Access + Refresh Token Pair

```
apps/api/src/modules/auth/
├── auth.module.ts
├── auth.controller.ts       ← /auth/google, /auth/apple, /auth/refresh, /auth/logout
├── auth.service.ts          ← token generation, refresh logic
├── strategies/
│   ├── google.strategy.ts   ← passport-google-oauth20
│   ├── apple.strategy.ts    ← passport-apple (Sign in with Apple)
│   └── jwt.strategy.ts      ← validates Bearer token
└── guards/
    └── jwt-auth.guard.ts    ← protects all routes (global, with @Public() escape)
```

**Token flow:**
- **Access token:** 15-minute JWT (`Authorization: Bearer <token>`)
- **Refresh token:** 30-day opaque token stored in `refresh_tokens` DB table + httpOnly cookie
- On expiry: client calls `POST /auth/refresh` with refresh token cookie → gets new access token
- iOS Keychain stores refresh token via `expo-secure-store`

**`JwtAuthGuard`** registered globally in `app.module.ts`. Use `@Public()` decorator on public endpoints.

### Redis Usage

```typescript
// apps/api/src/config/redis.ts
import { CacheModule } from "@nestjs/cache-manager"
import { redisStore } from "cache-manager-ioredis-yet"

CacheModule.registerAsync({
  useFactory: () => ({
    store: redisStore,
    url: ENV.REDIS_URL,
    ttl: 300,         // default 5 min
  }),
  isGlobal: true,
})
```

**Redis use cases:**
- **Rate limiting** — `@nestjs/throttler` with Redis store (`ThrottlerStorageRedisService`)
- **PSA cert cache** — `cacheManager.set(certNumber, result, 86400)` (24h TTL, replaces DB table)
- **Pokemon dataset** — cache full dataset in memory (not Redis) on server startup
- **Session invalidation** — store refresh token JTI in Redis for fast revocation

### Rate Limiting

```typescript
// app.module.ts
ThrottlerModule.forRoot({
  throttlers: [
    { name: "global", ttl: 60000, limit: 300 },       // 300 req/min overall
    { name: "scan", ttl: 3600000, limit: 10 },         // 10 AI scans/hr (apply per-route)
    { name: "auth", ttl: 60000, limit: 10 },           // 10 auth attempts/min
  ],
  storage: new ThrottlerStorageRedisService(redisClient),
})
```

Use `@Throttle({ scan: { ttl: 3600000, limit: 10 } })` on the `POST /cards/scan` endpoint.

### Environment Validation

```typescript
// apps/api/src/config/env.ts
import { createEnv } from "@t3-oss/env-core"
import { z } from "zod"

export const ENV = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    APPLE_CLIENT_ID: z.string().min(1),
    APPLE_TEAM_ID: z.string().min(1),
    APPLE_KEY_ID: z.string().min(1),
    APPLE_PRIVATE_KEY: z.string().min(1),
    GEMINI_API_KEY: z.string().min(1),
    CLOUDFLARE_R2_ACCOUNT_ID: z.string().min(1),
    CLOUDFLARE_R2_ACCESS_KEY: z.string().min(1),
    CLOUDFLARE_R2_SECRET_KEY: z.string().min(1),
    CLOUDFLARE_R2_BUCKET: z.string().min(1),
    CLOUDFLARE_R2_PUBLIC_URL: z.string().url(),
    PRICECHARTING_TOKEN: z.string().min(1),
    ALLOWED_ORIGINS: z.string().min(1),
    OWNER_USER_ID: z.string().optional(),
    PORT: z.coerce.number().default(3000),
  },
  runtimeEnv: process.env,
})
```

Server crashes at startup with a clear error if any required variable is missing.

### `main.ts` — Bootstrap

```typescript
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: WinstonModule.createLogger(winstonConfig) })

  app.enableCors({ origin: ENV.ALLOWED_ORIGINS.split(","), credentials: true })
  app.use(helmet())                          // security headers (X-Frame-Options, HSTS, CSP, etc.)
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,                         // strip unknown properties
    forbidNonWhitelisted: true,
  }))
  app.useGlobalFilters(new GlobalExceptionFilter())
  app.useGlobalInterceptors(new TransformInterceptor())

  // Swagger
  const config = new DocumentBuilder()
    .setTitle("Cortinho API")
    .setVersion("1.0")
    .addBearerAuth()
    .build()
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config))

  await app.listen(ENV.PORT)
}
```

---

## Database (PostgreSQL + Prisma)

### `packages/db/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  openId        String?   @unique              // legacy Manus OAuth ID (migration)
  email         String    @unique
  name          String
  avatarUrl     String?
  role          Role      @default(USER)
  currency      Currency  @default(USD)
  createdAt     DateTime  @default(now())
  lastSignedIn  DateTime  @default(now())

  cards         Card[]
  transactions  Transaction[]
  sealedProducts SealedProduct[]
  refreshTokens  RefreshToken[]
}

model RefreshToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
}

model Card {
  id            String      @id @default(cuid())
  userId        String
  name          String
  category      Category
  status        CardStatus  @default(COLLECTION)
  sport         String?
  player        String?
  team          String?
  year          Int?
  setName       String?
  cardNumber    String?
  parallel      String?
  serialNumber  String?
  isRookie      Boolean     @default(false)
  isAutograph   Boolean     @default(false)
  isPatch       Boolean     @default(false)
  isGraded      Boolean     @default(false)
  gradeCompany  String?
  gradeValue    String?
  certNumber    String?
  condition     String?
  purchasePrice Decimal?    @db.Decimal(10, 2)
  currentValue  Decimal?    @db.Decimal(10, 2)
  purchaseDate  DateTime?
  imageUrl      String?
  imageKey      String?
  imageBackUrl  String?
  imageBackKey  String?
  notes         String?     @db.Text
  metadata      Json?       // extensible field for future attributes
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  priceHistory PriceHistory[]
  transactions Transaction[]

  @@index([userId, status])
  @@index([userId, category])
  @@index([userId, createdAt(sort: Desc)])
}

model Transaction {
  id              String          @id @default(cuid())
  userId          String
  cardId          String?
  type            TransactionType
  price           Decimal?        @db.Decimal(10, 2)
  platform        String?
  counterparty    String?
  tradedFor       String?
  notes           String?
  transactionDate DateTime        @default(now())
  createdAt       DateTime        @default(now())

  user User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  card Card? @relation(fields: [cardId], references: [id], onDelete: SetNull)

  @@index([userId, transactionDate(sort: Desc)])
}

model PriceHistory {
  id         String            @id @default(cuid())
  cardId     String
  userId     String
  value      Decimal           @db.Decimal(10, 2)
  source     PriceSource       @default(MANUAL)
  notes      String?
  recordedAt DateTime          @default(now())

  card Card @relation(fields: [cardId], references: [id], onDelete: Cascade)

  @@index([cardId, recordedAt(sort: Desc)])
}

model SealedProduct {
  id            String        @id @default(cuid())
  userId        String
  name          String
  category      Category
  setName       String?
  year          Int?
  productType   String?
  language      String?
  quantity      Int           @default(1)
  purchasePrice Decimal?      @db.Decimal(10, 2)
  currentValue  Decimal?      @db.Decimal(10, 2)
  purchaseDate  DateTime?
  imageUrl      String?
  imageKey      String?
  notes         String?       @db.Text
  status        SealedStatus  @default(COLLECTION)
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  user         User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  priceHistory SealedPriceHistory[]

  @@index([userId, status])
}

model SealedPriceHistory {
  id              String        @id @default(cuid())
  sealedProductId String
  userId          String
  value           Decimal       @db.Decimal(10, 2)
  notes           String?
  recordedAt      DateTime      @default(now())

  sealedProduct SealedProduct @relation(fields: [sealedProductId], references: [id], onDelete: Cascade)
}

// Enums
enum Role          { USER ADMIN }
enum Currency      { USD EUR GBP DKK }
enum Category      { POKEMON SOCCER BASKETBALL FOOTBALL OTHER }
enum CardStatus    { COLLECTION WISHLIST FOR_SALE SOLD TRADED DRAFT }
enum SealedStatus  { COLLECTION FOR_SALE SOLD }
enum TransactionType { BUY SELL TRADE }
enum PriceSource   { MANUAL PRICECHARTING IMPORT }
```

**Notable changes from current MySQL schema:**
- `cuid()` for IDs (more readable than auto-increment, URL-safe)
- `Decimal` (proper Prisma type) not `String` in app layer
- `metadata Json?` on Card for future extensibility (no more schema migrations for new card attributes)
- `RefreshToken` table (new — required for JWT refresh flow)
- No `psa_cert_cache` table (moved to Redis with 24h TTL)

### Prisma Commands

```bash
pnpm db:generate    # prisma generate (regenerate client types)
pnpm db:migrate     # prisma migrate dev (dev) or prisma migrate deploy (prod)
pnpm db:studio      # prisma studio (visual DB browser)
pnpm db:seed        # prisma db seed (optional)
```

---

## Web Frontend (Next.js 15)

### Key Patterns

**`app/(app)/layout.tsx`** — authenticated shell (replaces AppLayout.tsx):
```tsx
export default async function AppLayout({ children }) {
  const session = await getServerSession()   // or auth() from next-auth
  if (!session) redirect("/")
  return (
    <QueryClientProvider>
      <CurrencyProvider>
        <div className="min-h-screen flex flex-col">
          <Header user={session.user} />
          <main className="flex-1 max-w-2xl mx-auto w-full px-4 pb-24">
            {children}
          </main>
          <BottomNav />
        </div>
      </CurrencyProvider>
    </QueryClientProvider>
  )
}
```

**API client** (`apps/web/lib/api-client.ts`):
```typescript
import axios from "axios"

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
})

// Interceptor: attach JWT access token from storage
api.interceptors.request.use(async (config) => {
  const token = getAccessToken()      // from memory or sessionStorage
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Interceptor: refresh token on 401
api.interceptors.response.use(null, async (error) => {
  if (error.response?.status === 401) {
    const newToken = await refreshAccessToken()   // POST /auth/refresh
    error.config.headers.Authorization = `Bearer ${newToken}`
    return api(error.config)
  }
  throw error
})
```

**React Query hooks** (`apps/web/lib/hooks/use-cards.ts`):
```typescript
export function useCards(params: ListCardsParams) {
  return useQuery({
    queryKey: ["cards", params],
    queryFn: () => api.get("/cards", { params }).then(r => r.data),
    staleTime: 30_000,
  })
}

export function useCreateCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCardDto) => api.post("/cards", data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cards"] })
      qc.invalidateQueries({ queryKey: ["cards", "stats"] })
    },
  })
}
```

**Next.js Auth:** Use `next-auth` v5 (Auth.js) with the NestJS backend as the auth server — OR — implement custom auth using the NestJS JWT endpoints and store tokens in memory (access) + httpOnly cookie (refresh). The latter is recommended to keep NestJS as the single auth truth.

**Pages to migrate** (content logic unchanged, just React Query hooks instead of tRPC):
- `DashboardPage` → `app/(app)/page.tsx`
- `CollectionPage` → `app/(app)/collection/page.tsx`
- `CardFormPage` → `app/(app)/cards/new/page.tsx`
- `CardDetailPage` → `app/(app)/cards/[id]/page.tsx`
- All others follow same pattern

**Components to keep unchanged:** All `components/ui/` (shadcn/ui), `AppLayout` (structural), `CardGrid`, `CurrencyContext` logic.

---

## Mobile App (Expo + React Native)

### Shared API Client

Same Axios instance pattern as web, but token stored in `expo-secure-store` (iOS Keychain / Android Keystore):

```typescript
// apps/mobile/lib/api-client.ts
import axios from "axios"
import * as SecureStore from "expo-secure-store"

export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
})

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("access_token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
```

### OAuth on iOS/Android

```typescript
import * as WebBrowser from "expo-web-browser"
import * as Linking from "expo-linking"

// Google sign in
const result = await WebBrowser.openAuthSessionAsync(
  `${API_URL}/auth/google?redirect=${Linking.createURL("auth/callback")}`,
  Linking.createURL("auth/callback"),
)
// NestJS OAuth callback redirects to deep link with tokens
// App extracts tokens, stores in SecureStore
```

### React Query on Mobile

Same hooks as web (or extract to `packages/shared/hooks/` if signatures align):

```typescript
// Same useCards, useCreateCard, etc.
// Only difference: import from mobile api-client
```

### Key Mobile Screens

| Screen | RN-specific implementation |
|--------|---------------------------|
| Dashboard | `FlashList` for recent cards; `victory-native` charts |
| Collection | `FlashList` + `@gorhom/bottom-sheet` for filter sheet |
| Add Card | `expo-camera` → `expo-image-manipulator` (compress) → upload |
| Card Detail | `react-native-reanimated` for card flip |
| Charts | `victory-native` (replaces Recharts) |
| Images | `expo-image` (better caching than RN `Image`) |

---

## Storage — Cloudflare R2 Presigned Upload Flow

**Old flow (bad):** Client → base64 → NestJS → decode → Manus proxy → S3 (slow, 50MB body)

**New flow:**
1. Client calls `POST /storage/presign` → server returns `{ uploadUrl, publicUrl }`
2. Client does `PUT uploadUrl` with raw binary directly to R2 (no server involvement)
3. Client saves `publicUrl` in card creation payload
4. Server only stores the URL string — never touches image binary

```typescript
// apps/api/src/modules/storage/storage.service.ts
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

@Injectable()
export class StorageService {
  private r2 = new S3Client({
    region: "auto",
    endpoint: `https://${ENV.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: ENV.CLOUDFLARE_R2_ACCESS_KEY, secretAccessKey: ENV.CLOUDFLARE_R2_SECRET_KEY },
  })

  async getPresignedUrl(key: string, contentType: string) {
    const url = await getSignedUrl(this.r2, new PutObjectCommand({
      Bucket: ENV.CLOUDFLARE_R2_BUCKET, Key: key, ContentType: contentType,
    }), { expiresIn: 300 })
    return { uploadUrl: url, publicUrl: `${ENV.CLOUDFLARE_R2_PUBLIC_URL}/${key}` }
  }

  async deleteObject(key: string) {
    await this.r2.send(new DeleteObjectCommand({ Bucket: ENV.CLOUDFLARE_R2_BUCKET, Key: key }))
  }
}
```

`StorageService.deleteObject` called on `DELETE /cards/:id` and `DELETE /sealed/:id` to clean up orphaned images.

---

## Security Checklist

| Issue (current) | Fix |
|-----------------|-----|
| No security headers | `helmet()` in NestJS `main.ts` |
| No rate limiting | `@nestjs/throttler` with Redis store |
| Hardcoded PriceCharting token | Required in env schema, no fallback |
| No CORS | `app.enableCors()` with explicit `ALLOWED_ORIGINS` |
| No env validation | `@t3-oss/env-core` — crash on missing |
| In-memory OAuth token store | Replaced by proper JWT refresh token DB table |
| PSA cache grows forever | Redis with 24h TTL |
| `lastSignedIn` write on every request | Only written on refresh token use |
| base64 image upload overhead | Presigned URLs — server never touches binary |
| Sealed delete leaves orphaned S3 keys | `StorageService.deleteObject` on delete |
| Monetary values as strings | `Decimal` via Prisma — proper numeric type end-to-end |

---

## Environment Variables (Final)

```bash
# ─── Database ───────────────────────────────────────────
DATABASE_URL=postgresql://user:pass@host/cortinho

# ─── Cache ──────────────────────────────────────────────
REDIS_URL=redis://...

# ─── Auth ───────────────────────────────────────────────
JWT_ACCESS_SECRET=<32-char-random>
JWT_REFRESH_SECRET=<32-char-random>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
APPLE_CLIENT_ID=com.donkeypower.cortinho
APPLE_TEAM_ID=...
APPLE_KEY_ID=...
APPLE_PRIVATE_KEY=...

# ─── AI ─────────────────────────────────────────────────
GEMINI_API_KEY=...

# ─── Storage ────────────────────────────────────────────
CLOUDFLARE_R2_ACCOUNT_ID=...
CLOUDFLARE_R2_ACCESS_KEY=...
CLOUDFLARE_R2_SECRET_KEY=...
CLOUDFLARE_R2_BUCKET=cortinho-media
CLOUDFLARE_R2_PUBLIC_URL=https://media.cortinho.com

# ─── Market Data ────────────────────────────────────────
PRICECHARTING_TOKEN=...

# ─── App ────────────────────────────────────────────────
ALLOWED_ORIGINS=https://cortinho.com,http://localhost:3001
OWNER_USER_ID=<user cuid for admin>
PORT=3000
NODE_ENV=production

# ─── Web (Next.js public) ───────────────────────────────
NEXT_PUBLIC_API_URL=https://api.cortinho.com

# ─── Mobile (Expo public) ───────────────────────────────
EXPO_PUBLIC_API_URL=https://api.cortinho.com
```

---

## Implementation Phases

### Phase 0: Monorepo + Packages (Day 1–2)
- Root `pnpm-workspace.yaml`, `turbo.json`
- Create `packages/shared/` — migrate types, enums, constants from `shared/`
- Create `packages/db/` — Prisma schema (PostgreSQL), generate client
- Scaffold empty `apps/api/`, `apps/web/`, `apps/mobile/`

### Phase 1: NestJS API (Day 3–8)
- Bootstrap: `main.ts`, `app.module.ts`, helmet, CORS, ValidationPipe, Swagger
- `AuthModule`: Google OAuth, Apple Sign In, JWT access/refresh tokens
- `UsersModule`: profile, currency preference
- `CardsModule`: full CRUD, AI scan (Gemini), price history, CSV import, portfolio history
- `SealedModule`: full CRUD, price history
- `TransactionsModule`: list, create, delete
- `PokemonModule`: dataset lookup
- `StorageModule`: R2 presigned upload + delete
- Rate limiting, env validation, Redis caching
- Migrate and pass 67 existing unit tests (rewrite for Jest)

### Phase 2: Next.js Web App (Day 9–13)
- Next.js 15 App Router setup, Tailwind, shadcn/ui
- Auth flow (login → OAuth → token storage → protected routes)
- Axios API client with refresh interceptor
- React Query hooks for all entities
- Migrate all pages (content logic stays the same, swap tRPC hooks for useQuery/useMutation)
- Update image upload to presigned URL flow

### Phase 3: Expo Mobile App (Day 14–22)
- Expo Router setup, Expo SecureStore auth
- Google + Apple OAuth via `expo-web-browser`
- Core screens: Dashboard, Collection, Add Card (camera), Card Detail
- Remaining screens: Transactions, Wishlist, Account
- Charts (Victory Native), image handling (expo-image)

### Phase 4: Hardening + Launch Prep (Day 23–26)
- Sentry integration (web + mobile + API)
- Winston logging on API
- Playwright E2E tests (web critical paths)
- Maestro E2E tests (mobile: login, scan card, collection)
- Docker setup for API
- CI pipeline (GitHub Actions: lint → test → build → deploy)

---

## Verification Checklist

- [ ] `turbo run check` — all apps + packages pass TypeScript
- [ ] `turbo run test` — all tests pass (Jest for API, Vitest for web)
- [ ] `curl https://api.cortinho.com/health` → `{ status: "ok" }`
- [ ] `curl -I https://api.cortinho.com` shows `X-Frame-Options`, `Strict-Transport-Security`
- [ ] Swagger UI at `https://api.cortinho.com/docs` loads with all endpoints documented
- [ ] Start API with missing `GEMINI_API_KEY` → immediate crash with clear error message
- [ ] Sign in via Google (web) → JWT stored → API calls succeed → session persists
- [ ] Sign in via Google (iOS) → token in Keychain → API calls succeed
- [ ] Call `POST /cards/scan` 11 times → 11th returns `429 Too Many Requests`
- [ ] Add card with image → file in R2 → URL accessible at `media.cortinho.com`
- [ ] Delete card with image → R2 object also deleted
- [ ] Sealed product delete → R2 object deleted
- [ ] PSA cert lookup → cached in Redis → second call does not hit PSA API
- [ ] Currency change → all monetary values across all screens update
- [ ] Playwright: sign in → add card → verify in collection → delete
- [ ] Maestro (iOS): login → scan card → verify in collection

---

## Build Timeline

| Week | Deliverable |
|------|-------------|
| 1 | Monorepo + Prisma schema + NestJS core (auth, security, Swagger) |
| 2 | All NestJS modules (cards, sealed, transactions, pokemon, storage) |
| 3 | Next.js web app (all pages migrated, working end-to-end) |
| 4 | Expo mobile app core screens (dashboard, collection, add card) |
| 5 | Expo remaining screens + hardening + CI/CD + launch prep |
