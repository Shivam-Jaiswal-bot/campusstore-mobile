import type { CartItem } from '@/types/cart';
import type { Product } from '@/types/product';

// Pure cart operations: each takes the current array and returns a NEW array
// (or the same one when nothing changes). They never mutate their input, so
// React sees a new reference and re-renders. Kept free of React so they can be
// unit-tested directly (tests/cart.test.ts).
//
// Identity is the normalized Product.id — never the display name, so two
// products called "Notebook" in different categories stay separate rows.

/** Add one unit: increment the existing row, or append a new row with count 1. */
export function addItem(items: CartItem[], product: Product): CartItem[] {
  const existing = items.find((item) => item.product.id === product.id);
  if (!existing) return [...items, { product, count: 1 }];
  return items.map((item) =>
    item.product.id === product.id ? { ...item, count: item.count + 1 } : item,
  );
}

/** Units of one product in the basket (0 when absent). */
export function getCount(items: CartItem[], productId: string): number {
  return items.find((item) => item.product.id === productId)?.count ?? 0;
}

/**
 * Remove one unit. A row that reaches 0 is filtered OUT (no invisible
 * zero-count rows). Unknown ids are a no-op: the same array is returned.
 */
export function decrementItem(items: CartItem[], productId: string): CartItem[] {
  const existing = items.find((item) => item.product.id === productId);
  if (!existing) return items;
  if (existing.count <= 1) return items.filter((item) => item.product.id !== productId);
  return items.map((item) =>
    item.product.id === productId ? { ...item, count: item.count - 1 } : item,
  );
}

/**
 * Derived totals — computed from the rows every time, never stored in state,
 * so they can't drift out of sync with the basket.
 * totalItems = units (2 notebooks = 2 items, but 1 row).
 */
export function getTotals(items: CartItem[]): { totalItems: number; totalAmount: number } {
  return items.reduce(
    (totals, item) => ({
      totalItems: totals.totalItems + item.count,
      totalAmount: totals.totalAmount + item.product.price * item.count,
    }),
    { totalItems: 0, totalAmount: 0 },
  );
}

/** ₹ with exactly two decimals, e.g. 130 → "₹130.00". */
export function formatAmount(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

/** Remove a whole row regardless of its count. Unknown ids are a no-op. */
export function removeItem(items: CartItem[], productId: string): CartItem[] {
  return items.some((item) => item.product.id === productId)
    ? items.filter((item) => item.product.id !== productId)
    : items;
}

/**
 * Shelf price label: whole rupees stay short ("₹60"), anything with paise
 * always shows two decimals ("₹12.50", never "₹12.5").
 */
export function formatPrice(price: number): string {
  return Number.isInteger(price) ? `₹${price}` : formatAmount(price);
}
