import type { Product } from '@/types/product';

// A11 — one row in the basket.
// `count` is how many units the shopper selected; `product.quantity` is the
// PACK SIZE printed on the item (e.g. "750 ml"). They are different things.
export type CartItem = {
  product: Product;
  count: number;
};
