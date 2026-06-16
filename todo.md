# TCG Vault - TODO

- [x] Initialize project scaffold with auth and database
- [x] Design database schema (cards, transactions, users)
- [x] Create backend API routes (cards CRUD, transactions, stats, image upload)
- [x] Build app theme and global CSS (dark/light, TCG color palette)
- [x] Build mobile-first bottom navigation layout
- [x] Build collection page (card list with filters and search)
- [x] Build card detail page
- [x] Build add/edit card form (full fields, photo upload)
- [x] Build stats dashboard page
- [x] Build wishlist page
- [x] Build trade/sell tracking page (transactions)
- [x] Write and pass unit tests (15/15 passing)
- [x] Final polish and checkpoint

## New Features (Round 2)

- [x] CSV bulk import — backend parser + frontend upload UI with column mapping preview
- [x] Price history — schema migration, backend tracking endpoint, Recharts line chart on card detail
- [x] eBay price lookup — eBay Browse API proxy on server, price lookup button on card form/detail (awaiting EBAY_APP_ID from user)
- [x] Write tests for new features (36/36 passing)
- [x] Checkpoint and deliver

## New Features (Round 3)

- [x] Unified "Acquire Card" form — merge Add Card + acquisition method into one flow
- [x] Acquisition methods: Bought, Pulled (pack/box), Trade, Gift, Other
- [x] Auto-create linked buy/trade transaction on card creation
- [x] Sell/Trade flow — card picker from inventory + auto status update + transaction log
- [x] Update Transactions page to show linked card info and surface Sell/Trade CTA
- [x] Tests for unified acquisition and sell/trade flows (67/67 passing)
- [x] Checkpoint and deliver

## New Features (Round 4)

- [x] For Sale tab on Collection page — already present; enhanced with green accent color and price tag icon
- [x] Checkpoint and deliver

## New Features (Round 5)

- [x] Set EBAY_APP_ID secret (key works but API unreliable — replaced with PriceCharting)
- [x] Checkpoint and deliver

## New Features (Round 6)

- [x] Replace eBay price lookup with PriceCharting API
- [x] Remove EBAY_APP_ID dependency from backend
- [x] Update frontend price lookup component for PriceCharting results (shows ungraded + PSA 9/10 + BGS/CGC/SGC 10)
- [x] Checkpoint and deliver

## New Features (Round 7)

- [x] Move card number field to top of Acquire/Edit form
- [x] Live PriceCharting search as user types card number + name
- [x] Suggestion list UI — tap to auto-fill name, set, year, category, card number
- [x] Graceful fallback if no match found (proceed with manual entry)
- [x] Checkpoint and deliver

## New Features (Round 8)

- [x] Show "from PriceCharting · ungraded" label under Current Market Value when auto-filled by lookup
- [x] Clear label when user manually edits the value field
- [x] Checkpoint and deliver

## New Features (Round 9)

- [x] Show direct PriceCharting page link when a card is found but has no price data
- [x] Show eBay sold listings fallback search link when no price data is available
- [x] Checkpoint and deliver

## New Features (Round 10)

- [x] Backend PSA cert lookup endpoint (PSA public API)
- [x] PSA cert lookup UI on Acquire/Edit form — enter cert number, auto-fill card details
- [x] PSA cert lookup section on Card Detail page — verify/re-check cert info with PSA link
- [x] Checkpoint and deliver

## New Features (Round 11)

- [x] Add psa_cert_cache table to schema (cert number, JSON result, fetched_at)
- [x] Update psaCertLookup endpoint to check cache before calling PSA API
- [x] Store result in cache after successful PSA API call
- [x] Improve error message when quota is exceeded (show retry time)
- [x] Checkpoint and deliver

## New Features (Round 12)

- [x] Remove PSA cert API lookup from CardFormPage — replace with plain cert number field + "Verify on PSA" link
- [x] Remove PSA cert API lookup from CardDetailPage — show cert number with "Verify on PSA" link button
- [x] Checkpoint and deliver

## New Features (Round 12 - continued)

- [x] Fix TypeScript error in grading section (unclosed div)
- [x] Remove PSA cert API lookup from CardDetailPage — show cert number + "Verify on PSA" link
- [x] Rebuild CardLookup: set + card number fields for Pokémon; player + year + set for sports cards
- [x] Checkpoint and deliver

## New Features (Round 13)

- [x] Run certNumber schema migration
- [x] Redesign global theme — white/grey/orange color palette, simplified UI
- [x] Fix CardFormPage: cert number field + simplified category-aware card lookup
- [x] Update CardDetailPage: cert number + Verify link (no PSA API), apply new theme
- [x] Update TransactionsPage, WishlistPage, SellTradePage with white/grey/orange theme
- [x] Checkpoint and deliver

## New Features (Round 14)

- [x] Replace 🃏 emoji logo with dollar sign ($) SVG icon — modern tech style
- [x] Redesign global CSS — sharper typography, tighter spacing, modern card shadows
- [x] Modernize AppLayout navigation — cleaner header and bottom nav
- [x] Modernize Dashboard page
- [x] Modernize Collection page
- [x] Modernize Card Form, Card Detail, Transactions, Wishlist, SellTrade pages
- [x] Checkpoint and deliver

## New Features (Round 15)

- [x] Rename app to CortCollect (title, logo wordmark, page title, meta)
- [x] Card photo upload on Add/Edit Card form (camera capture + file picker, upload to S3)
- [x] Value sparkline on card grid tiles (price trend arrow based on price history)
- [x] Checkpoint and deliver

## New Features (Round 16)

- [x] Add collection summary bar to CollectionPage (total cards, total value, total P&L for current filter)
- [x] Change Pokémon icon to monster emoji (👾)
- [x] Checkpoint and deliver

## New Features (Round 17)

- [x] Add currency column to users table (DKK, EUR, USD, GBP)
- [x] Create currency preference API (get + set)
- [x] Build CurrencyContext so all pages use the user's preferred currency
- [x] Add currency selector to account/profile page
- [x] Update all monetary displays to use selected currency
- [x] Checkpoint and deliver

## Bug Fixes (Round 18)

- [x] Fix CardFormPage price field currency symbol — use user's selected currency symbol instead of hardcoded $
- [x] Checkpoint and deliver

## New Features (Round 23)

- [x] Rename app from CortCollect to Cortinho.com (title, wordmark, login, meta, loading screen)
- [x] Checkpoint and deliver

## New Features (Round 24)

- [x] Update color scheme to Brazilian flag colors (deep green, golden yellow, sky blue)
- [x] Update global CSS variables
- [x] Update all hardcoded orange color classes across components and pages
- [x] Checkpoint and deliver

## Bug Fixes (Round 25)

- [x] Restore scanCard AI endpoint in server (lost during checkpoint rebase)
- [x] Restore AI scan UI in CardFormPage (hero button, handleScanImage, bulk scan, auto price lookup)
- [x] Checkpoint and deliver

## New Features (Round 26 - Simplified Card Creation)

- [x] Rebuild Add Card as two-step flow: Step 1 = Scan/Manual entry → Step 2 = Review draft & Approve
- [x] Remove PriceCharting lookup from card creation entirely
- [x] Simplify the form — fewer fields upfront, only essentials required
- [x] AI scan produces a draft card for user to review before saving
- [x] Checkpoint and deliver

## New Features (Round 27)

- [x] Add "draft" status to card status enum in DB schema
- [x] Add "Save as Draft" button to CardFormPage Step 2 review screen
- [x] Add Drafts tab to CollectionPage showing draft cards
- [x] Add "Get Current Value" PriceCharting lookup button to CardDetailPage (collapses/expands, auto-triggers on tap)
- [x] Checkpoint and deliver

## New Features (Round 28 - Front & Back Images)

- [x] Add imageBackUrl column to DB schema and server upsert
- [x] Update CardFormPage with Front and Back upload slots
- [x] Add card flip animation to CardDetailPage (tap to flip front/back)
- [x] Update AI scan to accept both front and back images
- [x] Checkpoint and deliver

## Bug Fixes (Round 28 continued)

- [x] Fix Card # field error on Add Card form
- [x] Rename "Serial Number" to "Numbered Card" throughout the app

## UX Fixes (Round 29)

- [x] Move Card # field to the core (always-visible) section of the Add Card draft review form
- [x] Move Numbered Card field to core section of draft review form
- [x] Move Parallel/Insert field to core section of draft review form
- [x] Move Autograph toggle to core section of draft review form
- [x] Move Rookie Card toggle to core section of draft review form

## Bug Fixes (Round 30)

- [x] Fix crash when saving a card ("An unexpected error occurred") — useState(showBack) was placed after early returns, violating React hooks rules

## New Features (Round 31)

- [x] Add RC, Auto, Parallel badges to card grid tiles
- [x] Add Rookie and Autograph filter toggles to Collection page
- [x] Wire new filters through to server list query

## New Features (Round 32)

- [x] Show all Pricecharting price tiers (ungraded, graded) in price lookup UI
- [x] Add "Log this price" button to save selected Pricecharting value to price history
- [x] Update card currentValue when price is logged from lookup

## UX (Round 33)

- [x] Add optional note field when logging a price from Pricecharting lookup

## UX (Round 34)

- [x] Add "Log price manually" section on Card Detail page (price + source note, no search required)

## New Features (Round 35)

- [x] Bundle Pokémon TCG card dataset locally and create server-side lookup endpoint
- [x] Enrich Pokémon card scans using local dataset (verified set, number, rarity, official image)
- [x] Add collection value over time chart to Dashboard
- [x] Add duplicate detection when adding a card
- [x] Add set completion tracker

## New Features (Round 36)

- [x] Add "Slabs" (isGraded) filter pill to Collection page filter bar
- [x] Add value breakdown by category and raw/slab to Collection page header
- [x] Update server stats to include value split by category and graded/raw

## UX (Round 37)

- [x] Add grade company + score badge overlay (e.g. "PSA 10") to card tiles in CardGrid — colour-coded by company (PSA=blue, BGS=red, CGC=orange, SGC=green)

## New Features (Round 38)

- [x] Create public landing page (hero, feature highlights, sign-in CTA) for unauthenticated visitors

## UX (Round 39)

- [x] Add animated hero background to landing page showcasing app features in action

## UX (Round 40)

- [x] Add founding-friends free-access banner and April 1st public launch countdown to landing page

## Bug Fixes (Round 41)

- [x] Fix auto-redirect to sign-in page after time on landing page — excluded auth.me from global UNAUTHORIZED redirect handler

## Cleanup (Round 42)

- [x] Remove Sets tab from bottom nav, route, and SetsPage component

## New Features (Round 43)

- [x] Improve Collection page value breakdown: prominent Raw / Slabs / Sealed split with Slabs filter pill
- [x] Add Sealed Products type to DB schema (sealedProducts table with name, set, category, condition, cost, currentValue, imageUrl, notes)
- [x] Add server procedures: sealed.upsert, sealed.list, sealed.delete, sealed.priceHistory.add, stats updated to include sealed value
- [x] Build Add/Edit Sealed Product form page (/sealed/new, /sealed/:id/edit)
- [x] Add Sealed Product detail page (/sealed/:id) with price history and log price
- [x] Integrate Sealed products into Collection grid, Sealed filter pill, and value breakdown
- [x] Add Sealed nav entry point (from Add button or Collection page)

## Bug Fixes (Round 44)

- [x] Permanently fix auto-redirect to sign-in from landing page — CurrencyProvider (calling protected user.preferences endpoint) was mounted outside AuthenticatedRoutes; moved it inside so it never fires for unauthenticated visitors

## Bug Fixes (Round 46)

- [x] Investigate Card # field — field itself is fine (plain text input); root cause was cards.list and sealed.list limit capped at 100/200 but Collection page requests 9999 for value aggregation; raised server limits to 10000

## Bug Fixes (Round 47)

- [x] Fix login error in Safari — two-step OAuth flow: callback stores token in memory, redirects to /auth/complete (same origin), which calls /api/oauth/set-cookie to set cookie via same-origin request that Safari trusts

## Content Updates (Round 48)

- [x] Change launch date from April 1st to August 1st on landing page
- [x] Add "Cortinho.com er en del af Donkey Power Holding" to landing page footer
