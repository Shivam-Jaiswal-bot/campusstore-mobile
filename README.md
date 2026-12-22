# CampusStore 📚🥤

A mobile campus-essentials browsing app built with **Expo + React Native + TypeScript**.
Students can explore stationery, snacks, study gear, bottles and hostel room essentials.
Guests browse a live Supabase catalogue and build a basket; students can create an account, view a
protected profile and sign out. This is a browsing interface only (no checkout, orders or payments).

## Setup (fresh clone → live catalogue)

You need Node 20+, Expo Go on a phone (or a simulator), and **your own** free Supabase project. No
credentials of the author are needed or included.

1. **Install:** `npm install`
2. **Database:** in Supabase → SQL Editor, run these files in order:
   1. [`database/schema.sql`](database/schema.sql): `category` and `products` tables, constraints, RLS on.
   2. [`database/seed.sql`](database/seed.sql): 5 categories and 16 products (idempotent).
   3. [`database/permissions.sql`](database/permissions.sql): SELECT-only grants and read policies for
      `anon` and `authenticated`.
   4. Optional: [`database/constraint-tests.sql`](database/constraint-tests.sql) (self-checking, rolls
      back) and [`database/queries.sql`](database/queries.sql) (A7 exercises).
3. **Auth:** Authentication → Providers → Email: enabled. For class testing, turn **Confirm email**
   off in this development project. With it on, the app shows a "confirm your email" message instead.
4. **Environment:** `cp .env.example .env`, then fill in `EXPO_PUBLIC_SUPABASE_URL` and the
   **publishable** key `EXPO_PUBLIC_SUPABASE_KEY` (Project Settings → API). Never use the secret or
   service-role key: every `EXPO_PUBLIC_*` value ships inside the app bundle. `.env` is git-ignored.
5. **Verify the API:** `node --env-file=.env scripts/verify-api.mjs` checks guest reads and a denied
   guest write. Add `VERIFY_EMAIL` and `VERIFY_PASSWORD` for a disposable test account to repeat the
   reads and denied PATCH/DELETE/INSERT as the `authenticated` role. A Postman collection is in
   [`docs/postman/`](docs/postman/).
6. **Run:** `npx expo start`, then scan the QR code with Expo Go (or press `i` / `a` / `w`).

## Checks

```bash
npm test            # 50 unit tests: cart, validation, auth outcome, profile, sign-out logic
npm run typecheck   # tsc --noEmit for the app + tests
npx expo lint
```

## Milestones

| Tag | Milestone | Status |
| --- | --- | --- |
| `assignment-1` | Static Home shell | ✅ Done |
| `assignment-2` | Controlled search + reusable category grid | ✅ Done |
| `assignment-3` | Stack + Tabs + dynamic category screen | ✅ Done |
| `assignment-4` | Typed products + filtering + ProductCard | ✅ Done |
| `assignment-5` | FlatList catalog + empty/invalid states | ✅ Done |
| `assignment-6` | Supabase project + relational schema | ✅ Done |
| `assignment-7` | Seed campus catalogue + SQL exercises | ✅ Done |
| `assignment-8` | Secure Data API + Postman verification | ✅ Done |
| `assignment-9` | Expo SDK integration + live Home categories | ✅ Done |
| `assignment-10` | Live category products + robust grid | ✅ Done |
| `assignment-11` | Shared cart foundation (Context) | ✅ Done |
| `assignment-12` | ADD → quantity selector | ✅ Done |
| `assignment-13` | Floating cart summary | ✅ Done |
| `assignment-14` | Interactive cart screen | ✅ Done |
| `assignment-15` | Hardened shopping flow | ✅ Done |
| `assignment-16` | Signup / sign-in form | ✅ Done |
| `assignment-17` | Supabase Auth | ✅ Done |
| `assignment-18` | Protected profile | ✅ Done |
| `assignment-19` | Session persistence + logout | ✅ Done |
| `assignment-20` | Integrated milestone | ✅ Done |

## Architecture

```mermaid
flowchart TD
  subgraph Root["Root Stack (src/app/_layout.tsx)<br/>CartProvider · ThemeProvider · AppState token refresh"]
    Tabs["(tabs) — Home · Explore"]
    Cat["category/[id]<br/>live products"]
    Cart["cart<br/>rows · totals · clear"]
    Signup["signup<br/>create account / sign in"]
    Profile["profile<br/>protected"]
  end
  Tabs -- "category card" --> Cat
  Tabs -- "View cart bar" --> Cart
  Cat -- "View cart bar" --> Cart
  Tabs -- "Account 👤" --> Profile
  Profile -- "no session → replace" --> Signup
  Signup -- "session → replace" --> Profile
  Profile -- "Sign out → clear basket, replace" --> Signup
  Signup -- "already signed in → replace" --> Profile
```

| State | Owner | Lifetime |
| --- | --- | --- |
| Catalogue (categories, products) | Supabase Postgres, read with the publishable key and protected by RLS | Server |
| Basket `cartItems: CartItem[]` + derived totals | `CartContext` (React state) | In memory; cleared on logout, reset on cold restart |
| Auth session | supabase-js (AsyncStorage on native, localStorage on web) | Persists across restarts and auto-refreshes |
| Current user (profile) | `getUser()` on every profile focus | Never cached by the app |

## Auth flow

```mermaid
sequenceDiagram
  actor S as Student
  participant App
  participant Auth as Supabase Auth
  S->>App: Submit form (validated locally first)
  App->>Auth: signUp / signInWithPassword
  Auth-->>App: { user, session } or error
  alt session present
    App->>App: router.replace('/profile')
  else user but no session
    App-->>S: "Confirm your email — not signed in"
  else error
    App-->>S: friendly message (wrong password / offline / duplicate)
  end
  S->>App: Open profile (every focus)
  App->>Auth: getSession → getUser (server check)
  Auth-->>App: user or 401/403
  S->>App: Sign out
  App->>Auth: signOut({ scope: 'local' })
  App->>App: getSession() still present? → error : clear basket, replace('/signup')
```

The route guard is only a UX feature. Writes are blocked by **grants + RLS** in Postgres, for guests and
signed-in users alike.

## Integrated test matrix (A20)

Observed on the web build against local mocks that use the real Supabase REST and Auth request/response
formats. Run on 2026-12-22 · `npm test` **50/50** · `npx tsc --noEmit` **0 errors** · `npx expo lint`
**0 problems**.

| # | Scenario | Expected | Observed |
| --- | --- | --- | --- |
| 1 | Guest opens Home | Live categories, no cart bar | ✅ 6 categories (mock), no bar |
| 2 | Notebook ×2 + gel pen ×1 | Bar 3 items ₹130.00 | ✅ |
| 3 | Cart → decrease notebook | Total ₹80.00 | ✅ |
| 4 | Back to Home | Bar 2 items ₹80.00 | ✅ |
| 5 | Guest taps Account | → `/signup` | ✅ |
| 6 | Sign up "Demo Shopper A" | → `/profile` showing that user | ✅ |
| 7 | Continue shopping | Basket kept through auth: 2 items ₹80.00 | ✅ |
| 8 | Signed-in user opens Snacks | Catalogue readable | ✅ |
| 9 | Sign out → Home | `/signup`; no bar; catalogue still browsable | ✅ |
| 10 | Deep link `/signup` while signed in | → `/profile` (A20 fix) | ✅ |
| 11 | Missing `.env` | Config message on Home / profile / sign-in submit; no crash | ✅ |
| 12 | Catalogue offline (HTTP 503) | Error + Retry, distinct from empty or not-found | ✅ (A15) |
| 13 | Auth offline | "Can't reach the server…" on the form and profile; Retry recovers | ✅ (A17, A18) |
| 14 | Invalid category `/category/999`, `/category/abc` | "Category not found" | ✅ (A10, A15) |
| 15 | Wrong password | "Email or password is incorrect." | ✅ (A17) |
| 16 | Signup without a session (confirmation on) | Notice, no access | ✅ (A17) |
| 17 | Reload with a stored session | Still signed in | ✅ (A19) |
| 18 | Two users with logout between them | Only the second identity; basket cleared | ✅ (A19) |
| 19 | Server logout fails | Honest "signed out on this device, server unconfirmed" | ✅ (A19) |
| 20 | `verify-api.mjs`, secure project + test account | 13/13: both roles read, all writes 401/403 | ✅ (mock) |
| 21 | `verify-api.mjs`, project allowing authenticated writes | Flags 3 FAILs, exit code 1 | ✅ (mock) |
| 22 | SQL grants and RLS for `anon` and `authenticated` | SELECT only; INSERT/UPDATE/DELETE denied | ✅ PGlite (A8) |

**Needs the developer's own project and device (not run here):** steps 1–10 on Expo Go against a real
Supabase project, `verify-api.mjs` against that project, and the A19 force-quit/reopen on a phone.

### A20 robustness fix

**Account switching without logout kept the previous basket.** A signed-in user could reach `/signup`
(deep link or an old history entry) and sign in as a different account. No logout happened, so the
basket was not cleared. This was observed during A18 testing. `/signup` now checks the session on focus
and replaces the route with `/profile`, so switching accounts always goes through **Sign out**, which
clears the basket. Re-test: matrix row 10.

## Known limitations

- No checkout, orders or payments (out of scope by design). The basket is in memory only.
- Cart rows keep a price snapshot from when the item was added.
- Session tokens are in AsyncStorage (unencrypted). Production would use the keychain via
  `expo-secure-store` and also add password reset and email-confirmation deep links.
- Supabase GET requests retry on 503, so a failing catalogue shows "Loading" for a few seconds before
  the error.
- `user_metadata.full_name` is user-editable and used only for display.
- The automated end-to-end runs above used the web build and local mocks. On-device runs are listed
  as pending, not claimed.

## Final demo script (60–90 s)

1. **0–10 s:** launch the app; the live categories load (guest).
2. **10–25 s:** open Stationery; ADD a notebook, + to 2, ADD a gel pen; the bar shows 3 items ₹130.00.
3. **25–35 s:** View cart; decrease the notebook → ₹80.00; Back.
4. **35–50 s:** tap 👤 → sign-in screen; sign in with test account A → profile (initials, name, email).
5. **50–60 s:** Continue shopping; the basket is still 2 items ₹80.00.
6. **60–75 s:** 👤 → Sign out → sign-in screen; Back to shopping; no cart bar.
7. **75–90 s:** sign in as test account B → the profile shows only B.

Record on a phone with Expo Go. Redact emails if the recording is shared.

---

# Milestone log

## Assignment 1 — change summary

`src/app/index.tsx` replaces the Expo starter screen with a static CampusStore Home:

- **SafeAreaView** (`react-native-safe-area-context`) keeps content clear of the notch and status bar.
- **Header**: app name, the tagline "Ready for your next class" and the pickup location
  ("Student Centre, Gate 2"), laid out in a horizontal `flexDirection: 'row'` with `space-between`.
- **Search area**: an uncontrolled `TextInput` with an informative placeholder (state comes in A2).
- **ScrollView** containing the "Shop by Category" title, intro text, an info note, and a row
  showing store hours (Flexbox `row` with `flex: 1` items).
- All styles live in `StyleSheet.create` with one shared colour palette (navy + amber campus theme).
- Every string sits inside a `<Text>`; there is no raw text inside a `View`.

### Test scenarios (A1)

1. App launches → Home shows header, search bar and the "Shop by Category" section with no crash.
2. Tap the search box → keyboard opens and typing works (uncontrolled).
3. Small phone / landscape → text stays readable and the content scrolls.
4. The Home and Explore tabs both still open.

## Assignment 2 — change summary

- **Controlled search**: `searchQuery` lives in `useState`; the `TextInput` uses `value` + `onChangeText`.
  A **Clear** button renders only when the input is non-empty, and a `Searching for: …` preview appears
  when `searchQuery.trim()` is non-empty. Data is intentionally **not filtered** yet.
- **Typed data**: `src/data/categories.ts` exports `type Category = { id; name; image }` and 5 campus
  categories (stationery, snacks, study gear, bottles, room essentials).
- **Reusable card**: `src/components/CategoryCard.tsx` takes `category: Category` and an
  `onPress(category)` callback; it is an accessible `Pressable` with an image and a text fallback if the
  image fails to load.
- **Data-driven grid**: Home renders `categories.map(...)` with `key={category.id}` in a 2-column
  `flexWrap` grid. Tapping a card shows an `Alert` with that category's name (navigation comes in A3).

### Test scenarios (A2)

1. Type `  pens ` → preview shows `Searching for: pens`; Clear appears. Tap Clear → input and preview vanish.
2. Type only spaces → Clear is visible but no preview (trimmed query is empty).
3. All 5 cards come from the array; each tap alerts the matching category name.
4. A1 header, store hours and scrolling still work.

## Assignment 3 — change summary

- **Navigation layouts**: `src/app/_layout.tsx` is now a root **Stack**; the existing native tab
  navigator moved into the `(tabs)` group (`(tabs)/_layout.tsx`, `(tabs)/index.tsx`, `(tabs)/explore.tsx`).
  Group folders don't change URLs, so Home is still `/`.
- **One dynamic route**: `src/app/category/[id].tsx` serves every category. It reads
  `useLocalSearchParams<{ id: string }>()`, looks the category up with `categories.find(...)` and sets
  the header with `<Stack.Screen options={{ title: category?.name ?? 'Category' }} />`.
- **Home** replaces the A2 alert with
  `router.push({ pathname: '/category/[id]', params: { id: category.id } })` inside the press callback.
- **Invalid IDs** (`/category/999`) render "Category not found" instead of crashing; the Stack header
  provides Back to Home.
- Fixed a TypeScript error in the Expo template's web tab button (`app-tabs.web.tsx` ref type).

### Test scenarios (A3)

1. Tap each of the 5 categories → the header and body show that category's name and ID.
2. Detail screen opens above the tabs (tab bar hidden); Back returns to Home with search text intact.
3. Open `/category/999` → "Category not found", no crash.
4. A1/A2 features (search preview, Clear, grid, Explore tab) still work.

## Assignment 4 — change summary

- **Typed products**: `src/data/products.ts` exports
  `type Product = { id; categoryId; name; price: number; quantity: string; image }` and 12 campus
  products (3 stationery, 3 snacks, 2 study gear, 2 bottles, 2 room essentials). Every `categoryId`
  matches a real `Category.id` (checked: 0 orphans).
- **Reusable card**: `src/components/ProductCard.tsx` takes `product: Product` and
  `onAdd: (product: Product) => void`; shows image (with text fallback), name (max 2 lines), pack
  size, `₹` price (added in the UI, numeric in data) and an ADD button.
- **Filtering**: the category screen uses `products.filter(p => p.categoryId === id)` and renders
  the result with `ScrollView` + `map` (stable `key={product.id}`) in a two-column wrap.
- **ADD** shows a product-specific "Cart coming soon" alert — no cart state, counters or storage.
- Unknown category IDs still show "Category not found".

### Test scenarios (A4)

1. Stationery shows exactly its 3 items (no snacks); every category shows only its own products.
2. ADD on "Gel Pen Set" alerts with "Gel Pen Set"; each ADD names its own product.
3. Prices show as `₹60`, `₹950`, … while `price` stays a number in data.
4. `/category/999` → "Category not found"; Back, tabs and Home search still work.

## Assignment 5 — change summary

- The category screen now renders products with a **FlatList**: `data={categoryProducts}`,
  `renderItem={({ item }) => …}`, `keyExtractor={(item) => item.id}`, `numColumns={2}` and
  `columnWrapperStyle` for even spacing. Cards use a fixed 48.5% cell width, so a lone last card in an
  odd-sized category keeps the same size instead of stretching.
- **ListHeaderComponent** shows the category title and live item count.
- **ListEmptyComponent** explains that a *valid* category has no products.
- An **unknown ID** renders a separate full-screen "Category not found" view with a Back to Home button.
- ADD still shows only the product-specific placeholder alert.

### Test scenarios (A5)

| # | Scenario | Expected |
| --- | --- | --- |
| 1 | Open each of the 5 categories | Correct title, count and only matching products, 2 per row |
| 2 | Open Stationery (3 items, odd) | Third card same width as the others, left-aligned |
| 3 | Temporarily add a category with no products (verified with a `test-empty` category, then removed) | "Nothing on this shelf yet" empty message |
| 4 | Open `/category/999` | Different "Category not found" screen with Back to Home |
| 5 | ADD on any card | Alert names that product; nothing else changes |
| 6 | Back / tabs / Home search preview / Clear | All A1–A4 behaviour still works |

## Navigation flow (A5)

```text
Root Stack (src/app/_layout.tsx)
├── (tabs)  — native tabs, header hidden
│   ├── Home      /          search preview + category grid ──tap card──┐
│   └── Explore   /explore                                              │
└── category/[id] /category/:id  ◀── router.push({ pathname: '/category/[id]', params: { id } })
        ├── valid id, products  → FlatList grid (2 columns) → ADD alert
        ├── valid id, 0 products → ListEmptyComponent
        └── unknown id          → "Category not found" → Back to Home
```

## Folder structure (A5)

```text
src/
  app/
    _layout.tsx            # root Stack
    (tabs)/
      _layout.tsx          # native tabs (Home, Explore)
      index.tsx            # Home: controlled search + category grid
      explore.tsx          # Explore tab (template)
    category/
      [id].tsx             # one dynamic screen for every category
  components/
    CategoryCard.tsx       # reusable category card (category + onPress)
    ProductCard.tsx        # reusable product card (product + onAdd)
  data/
    categories.ts          # Category type + 5 categories
    products.ts            # Product type + 12 products
```

## TypeScript models (A5)

```ts
type Category = { id: string; name: string; image: string };

type Product = {
  id: string;
  categoryId: string; // → Category.id (one category, many products)
  name: string;
  price: number;      // numeric; ₹ added in the UI
  quantity: string;   // pack size, e.g. "750 ml"
  image: string;
};
```

## Assignment 6 — Supabase relational schema

The app still uses the local arrays at this milestone; this step only builds the backend.

**Setup (in your own Supabase development project):**

1. Create a project → open **SQL Editor** → run [`database/schema.sql`](database/schema.sql) once
   (it is re-runnable thanks to `IF NOT EXISTS`).
2. In **Project Settings → Data API**, make sure the Data API is enabled and `public` is an exposed schema.
3. Run [`database/constraint-tests.sql`](database/constraint-tests.sql); every NOTICE line should say `PASS`.
   Each test creates throwaway rows inside a block that is rolled back, so nothing is kept.

**Schema**

```text
category                               products
──────────────────────────             ───────────────────────────────────────────
id          bigint identity PK  ◀──┐   id            bigint identity PK
name        text  NOT NULL UNIQUE  │   name          text NOT NULL
image       text  NOT NULL https   │   image         text NOT NULL (https only)
created_at  timestamptz default    │   quantity      text NOT NULL   (pack size)
                                   │   price         numeric(10,2) NOT NULL, CHECK >= 0
                                   └── category_id   bigint NOT NULL FK, ON DELETE RESTRICT
                                       stock         integer default 0, CHECK >= 0
                                       is_available  boolean default true
                                       created_at    timestamptz default now()
                                       UNIQUE (category_id, name)
```

**One-to-many relationship:** each product row stores exactly one `category_id`; a category can be
referenced by many products. The foreign key rejects orphans (a `category_id` that doesn't exist), and
`ON DELETE RESTRICT` stops a category from being deleted while products still point at it.
`numeric(10,2)` stores exact money values (no floating-point rounding); `quantity` stays text because
it is a label such as "750 ml", not a number we calculate with.

**Security:** RLS is enabled on both tables. With RLS on and no policies, client roles see zero rows;
read-only policies come in A8. No write policies are created for client roles.

**Constraint test results** (verified locally against PostgreSQL 19 / PGlite before submission):

| # | Test | Result |
| --- | --- | --- |
| 1 | Negative price | Rejected by `products_price_check` |
| 2 | `category_id` that doesn't exist | Rejected by `products_category_id_fkey` |
| 3 | `NULL` category name | Rejected (NOT NULL) |
| 4 | Duplicate category name | Rejected by `category_name_key` |
| 5 | Delete a category that has products | Rejected (RESTRICT) |
| 6 | Insert without an id | Generated identity id assigned |

## Assignment 7 — seed data and SQL exercises

1. Run [`database/seed.sql`](database/seed.sql) in the SQL Editor. It inserts **5 categories and
   16 products** in one batch. It is re-runnable: `ON CONFLICT DO NOTHING` (on `category.name` and on
   `(category_id, name)`) skips rows that already exist, so a second run adds nothing.
2. Insert **one product manually in Table Editor**: *Sticky Notes Pad* in Stationery (the values are
   in the comment at the bottom of `seed.sql`). It is deliberately not in the batch, so the two methods
   never duplicate a row. Result: **17 products**.
3. Run the exercises in [`database/queries.sql`](database/queries.sql).

Category IDs are never assumed. Products look up `category_id` by joining on the category name. IDs
can also have gaps: a skipped `ON CONFLICT` insert still uses up an identity value.

**Catalogue coverage:** Stationery 5 · Snacks & Drinks **3 (odd)** · Study Gear **3 (odd)** ·
Bottles & Flasks 2 · Room Essentials 4. Every category has at least 2 products, and every product
references a valid category (enforced by the FK). Images are HTTPS raster placeholders from
placehold.co, used **temporarily** until real photos exist.

**Query results** (fresh project, verified locally on PostgreSQL 19 / PGlite; your IDs may differ):

| Query | Result |
| --- | --- |
| Q1 all categories / products | 5 categories, 17 products |
| Q2 products in *Snacks & Drinks* | Cold Coffee Can, Oat Energy Bar, Roasted Peanuts |
| Q3 `ILIKE '%bottle%'` | Steel Water Bottle (case-insensitive match) |
| Q4a price < ₹100 | 8 products, cheapest Oat Energy Bar ₹35 → Mini Dustbin ₹99 |
| Q4b sort by price ascending | Oat Energy Bar ₹35 … Scientific Calculator ₹950 |
| Q5 JOIN to category names | 17 rows, each with its category name |
| Q6 count per category (LEFT JOIN) | Bottles 2, Room 4, Snacks 3, Stationery 5, Study Gear 3 |
| Q7 targeted image UPDATE | Exactly **1** row changed (Roasted Peanuts); 16 others untouched |

Q7's `WHERE` names one product *and* its category, and `RETURNING` shows the changed row. No bulk
or destructive update is used.

## Assignment 8 — secure, read-only Data API

**Keys.** The **project URL** and **publishable key** are public by design. They identify the
project and let requests act as the `anon` role, whose power is limited by grants and RLS. The
**database password** and **secret/service-role key** bypass those protections (the service role
skips RLS entirely), so they must never ship in a mobile bundle, where anyone can extract them.

**Setup**

1. Run [`database/permissions.sql`](database/permissions.sql). It revokes Supabase's default broad
   privileges, grants `SELECT` only to `anon` and `authenticated`, keeps RLS on and adds one SELECT
   policy per table, but only if that policy doesn't already exist. Its last three queries print the
   actual grants, RLS flags and policies; paste them into your evidence.
2. Postman: import [`docs/postman/campusstore.postman_collection.json`](docs/postman/campusstore.postman_collection.json)
   and set `supabaseUrl` and `publishableKey` (the `apikey` header only, never a privileged key).
3. Or run every check at once: copy `.env.example` to `.env`, fill in both values, then run
   `node --env-file=.env scripts/verify-api.mjs`. It prints PASS/FAIL per check and never prints the key.

**Three layers, three questions**

| Layer | Question it answers | CampusStore setting |
| --- | --- | --- |
| Table exposure (Data API) | Can the API reach this schema/table at all? | `public` exposed; only `category`, `products` used |
| Grants (privileges) | Which *operations* may this role attempt? | `anon`, `authenticated`: `SELECT` only |
| RLS policies | Which *rows* may a permitted operation see? | categories: all; products: `is_available = true` |

A guest `PATCH` fails at the grant layer (`42501 permission denied` → HTTP 401/403) before RLS is
even considered. Without the `REVOKE`, an UPDATE would still find no RLS policy and silently update
**0 rows** (HTTP 200, `[]`). That's why the verification script checks the status code, not just the data.

**Verified locally** (PostgreSQL 19 / PGlite with simulated `anon`/`authenticated` roles):

| Check | Result |
| --- | --- |
| Grants after `permissions.sql` (run twice) | `anon` and `authenticated`: `SELECT` on both tables; no duplicate policies |
| RLS enabled | `category` true, `products` true |
| `anon` reads before policies | 0 rows (RLS on, no policy) |
| `anon` reads after policies | 5 categories, 17 products |
| `anon` UPDATE / DELETE, `authenticated` INSERT | `permission denied`; price unchanged (₹90.00) |
| Gel Pen Set `is_available = false` | public product count 17 → 16; restored → 17 |

`scripts/verify-api.mjs` was also run against a mock API. It passes a secure configuration, flags a
configuration where writes silently succeed (5/6), and refuses to run with a secret key.

**Evidence to capture in your own project** (redact the key): the Postman GET responses (all
categories, all products, `category_id=eq.<id>`, `price=lt.100&order=price.asc`), the denied PATCH
plus a follow-up GET showing the price unchanged, the three verification query results, and the
`verify-api.mjs` output.

## Assignment 9 — live Home categories

- Installed `@supabase/supabase-js` with `npx expo install`.
- [`utils/supabase.ts`](utils/supabase.ts) creates **one** client from `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_KEY` (publishable key only). If either is missing, the client is `null` and
  `supabaseConfigError` holds a readable message, so the app shows an error instead of crashing.
  `.env` is git-ignored; `.env.example` has blank placeholders.
- `Category` moved to [`src/types/category.ts`](src/types/category.ts). `toCategory` normalizes the
  database's numeric `id` to a string, because route params are always strings.
- **Home** fetches `select('id, name, image')` ordered by id inside `useEffect` (once per mount). An
  `active` flag set to `false` in the cleanup function discards stale responses after unmount or retry.
  The screen shows four distinct states: **loading** (spinner), **error** (message + Retry; config
  errors have no Retry), **empty** ("No categories yet") and the **CategoryCard grid** built from
  fetched state only. There is no fallback to local arrays.
- Search preview, Clear, tabs and category navigation are unchanged.

**Migration checkpoint (known limitation):** the category screen still uses the A5 local arrays in
`src/data/`. Those records were re-keyed to the ids that `seed.sql` generates on a fresh project
(Stationery = `1` … Room Essentials = `5`), so tapping a live category opens the matching local
products. If your project's ids differ, align them using query Q1. A10 removes the local data.

### Test scenarios (A9)

Verified in the web build against a local mock of the Supabase REST API (same request format), and
server-rendered without a `.env`:

| # | Scenario | Observed |
| --- | --- | --- |
| 1 | API returns categories | Grid renders every fetched category, including one that exists only in the "database" |
| 2 | API returns HTTP 503 | "Couldn't load categories" + message + Retry; no cards, no local fallback |
| 3 | Retry after the API recovers | Error clears and the fetched categories render |
| 4 | API returns `[]` | "No categories yet" |
| 5 | No `.env` | "Supabase is not configured…" message, no crash |
| 6 | `/category/1` | Stationery with its local products (ids aligned) |

**To verify against your own project:** rename a category or change its image in Table Editor, then
reload Home. The change appears without editing source code.

## Assignment 10 — live product catalogue

**Architecture**

```text
Supabase (PostgreSQL + Data API, RLS: public SELECT only)
        ▲  HTTPS, publishable key (utils/supabase.ts)
        │
Home  ──select id,name,image from category──────────────▶ CategoryCard grid
  │ router.push({ pathname: '/category/[id]', params: { id } })   (id normalized to string)
  ▼
category/[id]  ──Promise.all ─┬─ category .eq('id', id).maybeSingle()
                              └─ products .eq('category_id', id).order('id')
        ▼
loading │ error (+Retry) │ not found │ ready → FlatList (2 cols) / ListEmptyComponent
```

- `Product` moved to [`src/types/product.ts`](src/types/product.ts) with `category_id` (renamed from
  `categoryId`). `toProduct` turns ids into strings and `price` into a number.
- The category screen runs both independent queries in parallel with `Promise.all`. `maybeSingle()`
  returns `null` for an unknown id, which shows **Category not found**. A non-numeric id (e.g.
  `/category/abc`) also shows not found, without sending a request.
- The `useEffect` dependencies are `[id, reloadKey]`, so a new route id triggers a new fetch. Each
  stored result carries the `id:reloadKey` that produced it, so a new id shows loading instead of the
  previous category's products. An `active` flag drops late responses.
- Four distinct states: **loading**, **request error** (with Retry; the SDK retries HTTP 503 a few
  times first), **not found** and **ready**. Ready shows the grid, or the empty-shelf message for a
  valid category with zero products.
- **Odd counts**: cells use `flex: 1`. When the count is odd, a layout-only spacer cell (hidden from
  accessibility) fills the empty column, so the last card keeps the same width. The header count uses
  the real product array and excludes the spacer. No fake product is ever inserted.
- **Removed** `src/data/categories.ts` and `src/data/products.ts`. Every category and product now
  comes from Supabase; nothing imports local catalogue data.
- ADD is still a product-specific placeholder alert (no cart, counters, auth or persistence).

**Security model:** the app holds only the public URL and publishable key. What that key can do is
decided in the database: `SELECT`-only grants plus RLS read policies (A8). Even a modified app can't
change prices or add products.

### Test scenarios (A10)

Verified in the web build against a local mock of the Supabase REST API (390 px wide viewport):

| # | Scenario | Observed |
| --- | --- | --- |
| 1 | Category with 3 products (odd) | "3 items on the shelf"; 3 cards, all the same width; only that category's products |
| 2 | Category with 2 products (even) | "2 items", 2 equal cards |
| 3 | Valid category with 0 products | "Nothing on this shelf yet" |
| 4 | `/category/999` (unknown numeric id) | "Category not found" (`maybeSingle` → `null`) |
| 5 | `/category/abc` (malformed id) | "Category not found"; no request sent |
| 6 | API returns HTTP 503 | After the SDK's retries: "Couldn't load this category" + message + Retry, distinct from 3–5 |
| 7 | `npx tsc --noEmit`, `npx expo lint` | No new errors (the one remaining lint error is in an Expo template hook) |

**Still to verify on a phone with your own project:** switching categories and Back; inserting or
editing a product in Table Editor, then reopening its category (the change shows without a code
edit). Images are placehold.co placeholders; on a network that blocks that host, the cards show
their letter fallback.

## Assignment 11 — shared cart foundation

- [`src/types/cart.ts`](src/types/cart.ts): `CartItem = { product: Product; count: number }`.
  `count` = units selected; `product.quantity` = pack size ("750 ml"). They are separate fields.
- [`src/lib/cart.ts`](src/lib/cart.ts): pure functions `addItem` and `getCount`. `addItem` uses
  `find` to check for the row, then either `map`s to a new row with `count + 1` or appends
  `{ product, count: 1 }`. It never mutates the old array or row. Identity is `product.id`, never the name.
- [`src/context/CartContext.tsx`](src/context/CartContext.tsx): typed context, `CartProvider` and
  `useCart()` (which throws a clear error outside the provider). Updates use the functional form
  `setCartItems(prev => addItem(prev, product))`.
- `CartProvider` wraps the root Stack **once** in `src/app/_layout.tsx`, so the basket survives
  navigation. A provider inside a category screen would reset every time that screen unmounted.
- ADD now calls `addToCart` (the placeholder alert is gone); live catalogue fetching is unchanged.
- **Temporary** testing aid: the category header shows `Cart rows: N · units: …` (replaced by the
  floating cart bar in A13).

### Test results (A11)

`npm test` → 5/5 pass (empty start, two adds = one row × 2, same name + different id = two rows,
no mutation, untouched rows reused). Browser run (web build, mock API):

| Acceptance case | Observed |
| --- | --- |
| Add the ₹50 notebook twice | `Cart rows: 1 · Spiral Notebook (Ruled) ×2` |
| Same display name, different ID (Study Gear has another "Spiral Notebook (Ruled)") | `Cart rows: 2` with ×2 and ×1 |
| Navigate to another category and back | Counts unchanged |
| No context error; empty initial state | `Cart rows: 0 · units: none` on first open |

## Assignment 12 — ADD becomes a quantity selector

- `decrementItem` (pure, in `src/lib/cart.ts`) lowers the count by one. A row reaching 0 is
  **filtered out** (no invisible zero-count rows). An unknown id returns the same array unchanged.
  The context exposes it as `decrementQuantity(productId)` with a functional update.
- `ProductCard` now takes `count`, `onAdd` and `onDecrement` props and keeps **no** local count state.
  The screen passes `getProductCount(product.id)` straight from context. When the count is 0 the card
  shows ADD; otherwise it shows `− count +`. Both controls have the same full-width footprint, so the
  card height never jumps on narrow two-column cards.
- Accessible labels: `Add <name>`, `Increase <name>`, `Decrease <name>`, and the count reads
  `<n> <name> in cart` (a polite live region). Buttons have `hitSlop`. The card itself isn't pressable,
  so a stepper tap can't trigger navigation.
- The FlatList also receives `extraData={cartItems}`, its documented signal that rows depend on
  state outside `data`.

### Test results (A12)

`npm test` → 9/9 pass, including the three A12 unit cases below. Browser run (web build, mock API):

| Acceptance case | Observed |
| --- | --- |
| ADD → 1 → plus → 2 → minus → 1 → minus → ADD | `ADD, 1, 2, 1, ADD` |
| ADD then tap plus 5 times rapidly | count = **6** (also a unit test of 5 queued functional updates) |
| Decrease an unknown id | Unit test: same array returned, other rows unchanged |
| Navigate away and back | Stepper still shows 6; other products still show ADD |

## Assignment 13 — floating cart summary

- `getTotals(items)` uses `reduce` to derive `totalItems` (sum of counts) and `totalAmount`
  (sum of `price × count`). The provider recomputes them from `cartItems` on every render, and they
  are **never stored** in their own state, so they can't disagree with the rows. `formatAmount` prints
  `₹` with exactly two decimals.
- [`src/components/FloatingCartBar.tsx`](src/components/FloatingCartBar.tsx): reusable bar showing the
  units, the amount and **View Cart ›**. It returns `null` when the basket is empty. It is mounted on
  Home (above the tab bar) and on the category screen (above the safe area). Both screens add bottom
  padding while the bar is visible, so it never covers the last product or the tab bar.
- **View Cart** runs `router.push('/cart')`. [`src/app/cart.tsx`](src/app/cart.tsx) is a minimal
  placeholder until A14, registered in the root Stack.
- Removed the temporary A11 `Cart rows` debug line.

### Test results (A13)

`npm test` → 13/13 pass. Browser run (web build, mock API with a ₹50 notebook and a ₹30 pen):

| Acceptance case | Observed |
| --- | --- |
| 2 × ₹50 notebook + 1 × ₹30 pen | Bar: **3 items, ₹130.00** |
| Decrease notebook once | **2 items, ₹80.00** |
| Remove all units | Bar disappears immediately |
| View Cart → Back | `/cart` shows `2 items · ₹80.00`; Back keeps the basket; Home's bar shows the same totals |
| Last item reachable | Scrolled to the end: last card's control bottom 648 px < bar top 687 px |

## Assignment 14 — interactive cart screen

- [`src/app/cart.tsx`](src/app/cart.tsx) replaces the placeholder with a **FlatList** of unique rows,
  keyed by `product.id`. [`CartRow`](src/components/CartRow.tsx) shows the image, name, pack size,
  unit price, count stepper, line total (`price × count`) and **Remove**.
- The rows reuse the context's `addToCart`/`decrementQuantity`. New provider actions are
  `removeFromCart(productId)` (pure `removeItem`) and `clearCart()`; the rows hold no cart logic.
- **Clear cart** asks for confirmation first ([`src/lib/confirm.ts`](src/lib/confirm.ts): a two-button
  `Alert` on native, the browser's `confirm` on web, because react-native-web's `Alert` has no
  buttons). Cancel changes nothing.
- The footer shows units and total from the same derived `totalItems`/`totalAmount`. When the last row
  goes, the screen switches to **Your cart is empty** with a **Start Shopping** button. No stale total
  or checkout button remains (there is no checkout in this set).

### Test results (A14)

`npm test` → 16/16 pass. Browser run (web build, mock API; the confirm dialog was stubbed in the
page, so no real dialog opened):

| Acceptance case | Observed |
| --- | --- |
| ₹80 × 2 + ₹25 × 3 | 2 rows, **5 items**, line totals ₹160.00 / ₹75.00, **₹235.00** |
| Remove the ₹80 row | Only Roasted Peanuts remains, **₹75.00** |
| Cancel Clear Cart | Confirm asked once; rows and total unchanged |
| Confirm Clear Cart | Empty view + Start Shopping, no total; floating bar hidden |
| Start Shopping → catalogue | Home with no bar; both products show **ADD** again |

## Assignment 15 — complete and harden the shopping flow

### Cart state design

```ts
// The ONLY cart state (CartContext, in memory):
cartItems: CartItem[]            // CartItem = { product: Product; count: number }

// Derived on every render, never stored:
totalItems  = Σ item.count
totalAmount = Σ item.product.price × item.count
```

| Action | Contract |
| --- | --- |
| `addToCart(product)` | Existing row → `count + 1`; otherwise append `{ product, count: 1 }` |
| `decrementQuantity(id)` | `count − 1`; at 0 the row is removed; unknown id → no-op |
| `removeFromCart(id)` | Removes the whole row; unknown id → no-op |
| `clearCart()` | `[]` (UI confirms first) |
| `getProductCount(id)` | Units of that product, `0` if absent |

All updates are functional (`setCartItems(prev => …)`) and immutable, and the provider wraps the root
Stack once. Tracing one product id: `ProductCard` (count prop) → `CartContext.cartItems` → derived
totals → `FloatingCartBar` and `CartScreen`. There is no second copy of business state anywhere.

**Package quantity vs selected count:** `product.quantity` is the pack size printed on the item
("750 ml"); `count` is how many packs the shopper picked. Two 750 ml bottles = `count: 2`,
`quantity: "750 ml"`.

**Why the cart resets after a cold restart:** `cartItems` lives in React state in memory. Closing
the app (or reloading the web page) discards it. Persistence (AsyncStorage or a cart table) is
outside this set. Cart actions never write to Supabase; the app code has no
insert/update/delete calls, only SELECTs.

**Known limitation:** a cart row stores a snapshot of the product. If the store changes a price after
it was added, the cart keeps the old price until the item is removed and re-added.

### Bugs fixed / robustness improvements

1. **Web hydration mismatch (reproduced):** every web load logged *"A tree hydrated but some
   attributes … didn't match"*. The server rendered the light theme while the browser's first render
   used dark. The root layout now uses the hydration-safe `@/hooks/use-color-scheme`, rewritten with
   `useSyncExternalStore` so it no longer sets state inside an effect. This also fixes the project's
   only lint error. After the fix, the server and client colour values match. The only console diffs
   left come from a browser extension (Dark Reader) that rewrites the page's HTML.
2. **Decimal shelf prices (reproduced in a unit test):** `₹{price}` rendered ₹12.50 as **"₹12.5"**.
   Product cards now use `formatPrice` (whole rupees stay "₹60"; anything with paise shows two
   decimals). The cart already used `formatAmount`.

### Accessibility and layout audit

- Every interactive control has a role and label: `Browse <category>`, `Add / Increase / Decrease
  <product>`, `Remove <product> from cart`, `Clear cart`, `View cart: <n> items, ₹…`, `Retry …`,
  `Start shopping`, `Clear search`. Counts are labelled `<n> <product> in cart`.
- Stable list keys everywhere: category id, product id, cart row = product id, plus one fixed key
  for the layout spacer.
- Safe area: tab screens pad the top; stack screens pad left/right/bottom; the floating bar sits above
  the tab bar or home indicator, and lists reserve space for it.
- Odd and even catalogue sizes keep equal-width cards (layout spacer); the money format is consistent
  (₹ + two decimals for totals).

### Regression matrix (A15)

Checks: `npm test` **19/19 pass** · `npm run typecheck` (app + tests) **0 errors** · `npx expo lint`
**0 problems**. Browser run on the web build against a mock Supabase REST API:

| # | Scenario | Expected | Observed |
| --- | --- | --- | --- |
| 1 | Add 2 notebooks + 1 pen (Stationery) | Cards 2 / 1; bar 3 items ₹130.00 | ✅ as expected |
| 2 | Then Snacks: coffee +, +, +, − | Card 2; bar 5 items ₹290.00 | ✅ |
| 3 | Home bar after Back | Same as category bar | ✅ 5 items ₹290.00 |
| 4 | Cart screen | 3 rows, ₹100 / ₹30 / ₹160, total ₹290.00 | ✅ |
| 5 | Remove pen in cart → Back | Cart ₹260.00; Home bar 4 items ₹260.00; pen card ADD; notebook card 2 | ✅ (all 4 surfaces agree) |
| 6 | Clear cart → re-add | Empty view, bar hidden; re-adding starts at 1 | ✅ (A14 run + unit test) |
| 7 | Valid empty category | "Nothing on this shelf yet" | ✅ |
| 8 | Unknown category `/category/999` | "Category not found" | ✅ |
| 9 | Network failure (HTTP 503) | "Couldn't load …" + message + Retry, distinct from 7/8 | ✅ Home and category |
| 10 | Reload the app on `/cart` | In-memory cart resets: "Your cart is empty" | ✅ |
| 11 | Cart actions vs database | No writes | ✅ no insert/update/delete in app code |

**Still to run on a phone/emulator:** the same flow on Expo Go against your own Supabase project,
recorded for the demo.

## Assignment 16 — signup / sign-in form

- [`src/app/signup.tsx`](src/app/signup.tsx): one screen with a **Create account / Sign in** switch.
  Signup asks for full name, email, password and confirmation; sign-in asks for email and password.
- Every input is controlled. Passwords use `secureTextEntry`; email uses `keyboardType="email-address"`,
  `autoCapitalize="none"` and autofill hints. The form sits in a `KeyboardAvoidingView` + `ScrollView`
  (`keyboardShouldPersistTaps="handled"`), so the submit button can be scrolled into view above the
  keyboard on small phones.
- [`src/lib/auth-validation.ts`](src/lib/auth-validation.ts) holds the pure, unit-tested rules: required
  fields, email shape, ≥ 8 characters on signup, matching confirmation. Name and email are trimmed;
  passwords are **never** trimmed or changed.
- Errors appear under each field with `accessibilityRole="alert"`. Switching mode clears both password
  fields, the errors and any notice.
- A valid submit shows only a local message saying **you are not signed in**. Nothing is sent yet.
- Home has an **Account** (👤) button that opens the form; the form has **Back to shopping**.

### Test results (A16)

`npm test` → 32/32 pass (13 new validation cases, including the 7/8-character boundary and untrimmed
passwords). Browser run (web build):

| Acceptance case | Observed |
| --- | --- |
| Blank signup | 4 errors: name, email, password, confirm |
| `asha@college`, 5-char password, mismatch | Email-format, 8-character and mismatch errors |
| Correct length but different confirmation | "Passwords do not match." |
| Sign-in mode | No name or confirm fields; switching cleared errors and the password; blank password → only "Enter your password." |
| Password fields | Rendered as `type="password"` (masked) |
| Valid sign-in / signup | Local "not signed in" notice, no request |
| Keyboard on a small phone | Check on device: `KeyboardAvoidingView` + scroll keep Submit reachable |

## Assignment 17 — Supabase Auth

- The account screen reuses `utils/supabase.ts` (public URL + publishable key). A missing client shows
  the configuration message instead of a request.
- **Signup:** `supabase.auth.signUp({ email, password, options: { data: { full_name } } })`.
  **Sign-in:** `supabase.auth.signInWithPassword({ email, password })`. Passwords go only to Supabase
  Auth. They are never stored in our tables and never logged; the screen has no `console` calls.
- [`src/lib/auth-result.ts`](src/lib/auth-result.ts) (unit-tested) decides the outcome. **Only a
  response with a real `session` counts as signed in.** A `user` without a session (email confirmation
  enabled) shows a "confirm your email — you are not signed in yet" message and grants no access.
  Errors map to short messages (wrong credentials, offline, duplicate account, rate limit).
- **Duplicate submissions are blocked** two ways: a `useRef` flag flips synchronously (so a second tap
  in the same frame is ignored), and `pending` state disables the button and shows a spinner with
  "Creating account…" / "Signing in…". Mode switching is blocked while a request is pending.
- On success, the passwords are cleared and the app runs `router.replace('/profile')`.
  `src/app/profile.tsx` is a temporary placeholder until A18.

**Supabase project setting for class testing:** Authentication → Providers → Email → turn **Confirm
email** off in your *development* project, so signups get an immediate session. Never do this in
production. With it on, the app correctly shows the confirmation message instead.

### Test results (A17)

`npm test` → 39/39 pass (7 new auth-outcome cases). Browser run (web build) against a local mock of the
Supabase Auth API that uses the real SDK request/response format, with each call delayed 1.5 s:

| Acceptance case | Observed |
| --- | --- |
| New account, immediate session | Navigated to `/profile` (`replace`) |
| Triple press during the pending request | "Creating account…" shown; the mock received exactly **1** signup request |
| Wrong password | "Email or password is incorrect."; stays on the form |
| Offline (auth server stopped) | "Can't reach the server. Check your connection and try again."; stays on the form |
| Signup with confirmation required (user, no session) | Confirmation notice, no navigation, no access |

**Still to verify in your Supabase project:** the new test user appears under Authentication → Users
with `full_name` in its metadata.

## Assignment 18 — protected profile

[`src/app/profile.tsx`](src/app/profile.tsx) checks access in two steps, inside an effect with an
`active` cleanup flag (no state updates after unmount):

1. **`supabase.auth.getSession()`**: is there a local session? None → `router.replace('/signup')`.
   The guest only ever sees "Checking your session…"; no private UI is rendered, and Back cannot
   return to the profile.
2. **`supabase.auth.getUser()`**: asks the **Auth server** who the token belongs to. A stored session
   can be expired or revoked, so only a server-confirmed user is displayed.

| State | UI |
| --- | --- |
| checking / redirecting | Spinner + "Checking your session…" |
| ready | Initials avatar, full name, email, member-since date, Continue shopping |
| network failure (fetch error / 5xx) | "Couldn't load your profile" + **Retry** (fresh check; old data never re-shown) |
| expired / invalid / revoked session | "Please sign in again" + **Sign In** |
| missing env config | Configuration message |

[`src/lib/profile.ts`](src/lib/profile.ts) (unit-tested) builds the view: initials from first and last
name, falling back to the email and then "?"; "CampusStore member" when `full_name` is missing or not
a string; "Unknown" for a missing or invalid date. `user_metadata` is user-editable, so it is used
**for display only, never for access decisions**. The route guard is a UX feature; the database is
still protected by RLS (A8).

Home's **Account** button now opens `/profile`. Guests are sent to sign in; signed-in users see their
profile.

### Test results (A18)

`npm test` → 46/46 pass (7 new profile-helper cases). Browser run (web build) against the local
Supabase Auth mock:

| Acceptance case | Observed |
| --- | --- |
| Guest taps Account | Lands on `/signup`; private UI never rendered (polled every 20 ms) |
| Sign up "Priya K Sharma" | Profile shows `PS`, the name, the email and "22 Dec 2026" |
| Offline, then Retry after reconnect | "Couldn't load your profile" + Retry → profile recovered |
| Token revoked on the server (local session still present) | `getUser` rejected → "Please sign in again" + Sign In, no private data |
| User with no `full_name` | `N` · "CampusStore member" · email |
| Switch from account A to B | Shows only B; no stale A data |

## Assignment 19 — session persistence and logout

- **Persistence** ([`utils/supabase.ts`](utils/supabase.ts)): `persistSession: true`,
  `autoRefreshToken: true`, and `storage: AsyncStorage` on native
  (`@react-native-async-storage/async-storage`, installed with `npx expo install`). On web the SDK
  keeps its default behaviour (browser localStorage, memory during server rendering). The **SDK owns
  the session**: the app never stores an `isLoggedIn` flag, a token or a password itself.
- **Token refresh lifecycle** ([`src/app/_layout.tsx`](src/app/_layout.tsx)): on native an `AppState`
  listener calls `startAutoRefresh()` in the foreground and `stopAutoRefresh()` in the background, and
  is removed on cleanup.
- **Re-check on every focus** (`useFocusEffect` in [`src/app/profile.tsx`](src/app/profile.tsx)):
  Back, deep links and returning from other screens all re-run `getSession` → `getUser`.
- **Logout:** `supabase.auth.signOut({ scope: 'local' })`, guarded by a synchronous ref plus a disabled
  "Signing out…" button. On success: clear the in-memory basket, drop the user data,
  `router.replace('/signup')`. Guest browsing stays available.

### What logout failure really means (SDK behaviour checked in auth-js 2.121 source)

`signOut({ scope: 'local' })` **removes the session from this device first**, then asks the server to
revoke the refresh token. A network or 5xx failure therefore returns an `error` even though this
device is already signed out. [`src/lib/sign-out.ts`](src/lib/sign-out.ts) (unit-tested) decides the
outcome from **whether a local session still exists** afterwards:

| After `signOut` | Outcome | UI |
| --- | --- | --- |
| no error, no session | signed out | → `/signup`, basket cleared |
| error, no session | signed out locally; server revoke unconfirmed | → `/signup` with *"You're signed out on this device, but the server couldn't be reached…"* |
| session still present | **failed** | Error on the profile, still signed in, button re-enabled; never claims success |

### Bug found and fixed during testing

A double tap on **Sign out** sent **2** logout requests: both taps ran before React re-rendered with
`signingOut = true`. Fixed with a `useRef` in-flight flag (the same pattern as the A17 form).
Re-test: 3 rapid taps → 1 request.

### Session persistence ≠ cart persistence

The *session* is persisted by the auth SDK and survives a restart. The *cart* is in-memory React state
(A11–A15): it resets on a cold restart and is **deliberately cleared on logout**, so the next shopper
on a shared phone never sees the previous basket.

**Security note:** AsyncStorage is unencrypted app storage. That is fine for a classroom project, but
it is not a complete production solution. A production app would keep the refresh token in the
platform keychain (e.g. `expo-secure-store` with a chunking adapter) and still rely on RLS on the
server.

### Test results (A19)

`npm test` → 50/50 pass (4 new sign-out cases). Browser run (web build) against the local Supabase Auth
mock:

| Acceptance case | Observed |
| --- | --- |
| Sign in, full page reload (≈ app reopen), open profile | Still signed in; profile shows the same user |
| Sign out | → `/signup`; basket (2 items) cleared; Back → Home, not the profile |
| Deep link to `/profile` after sign out | Redirected to `/signup`; no private data |
| 3 rapid taps on Sign out (1.5 s delay) | "Signing out…" shown; **1** logout request |
| Server logout fails (HTTP 503) | Honest "signed out on this device, server unconfirmed" notice; basket cleared; guest catalogue still works |
| Second account after logout | Profile shows only `SI · Sara Iyer`; nothing from the previous account |
| Leftover session whose user no longer exists on the server | "Please sign in again" |

**Still to verify on a phone (Expo Go):** force-quit and reopen with AsyncStorage; foreground and
background token refresh.

## Screenshots

| Home (iPhone 17 simulator) | Search (iPhone, Expo Go) |
| --- | --- |
| <img src="screenshots/a1-home.png" alt="CampusStore Home screen" width="280" /> | <img src="screenshots/a1-search.jpg" alt="Typing in the search box with the keyboard open" width="280" /> |

## Demo (A1)

[`demo/a1-demo.mp4`](demo/a1-demo.mp4) — 45 s on iPhone (Expo Go): app launch → typing in search →
ScrollView bounce → Explore tab.
