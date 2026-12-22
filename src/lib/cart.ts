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
