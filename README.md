# CampusStore 📚🥤

A mobile campus-essentials browsing app built with **Expo + React Native + TypeScript**.
Students can explore stationery, snacks, study gear, bottles and hostel room essentials.
This is a browsing interface only (no checkout).

## Run

```bash
npm install
npx expo start      # press i (iOS), a (Android), w (web) or scan the QR with Expo Go
```

## Milestones

| Tag | Milestone | Status |
| --- | --- | --- |
| `assignment-1` | Static Home shell | ✅ Done |
| `assignment-2` | Controlled search + reusable category grid | ✅ Done |
| `assignment-3` | Stack + Tabs + dynamic category screen | ✅ Done |
| `assignment-4` | Typed products + filtering + ProductCard | ✅ Done |
| `assignment-5` | FlatList catalog + empty/invalid states | ✅ Done |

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

## Screenshots

| Home (iPhone 17 simulator) | Search (iPhone, Expo Go) |
| --- | --- |
| <img src="screenshots/a1-home.png" alt="CampusStore Home screen" width="280" /> | <img src="screenshots/a1-search.jpg" alt="Typing in the search box with the keyboard open" width="280" /> |

## Demo (A1)

[`demo/a1-demo.mp4`](demo/a1-demo.mp4) — 45 s on iPhone (Expo Go): app launch → typing in search →
ScrollView bounce → Explore tab.
