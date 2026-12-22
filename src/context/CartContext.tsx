import { createContext, useContext, useState, type ReactNode } from 'react';

import { addItem, decrementItem, getCount, getTotals, removeItem } from '@/lib/cart';
import type { CartItem } from '@/types/cart';
import type { Product } from '@/types/product';

// A11 — app-wide basket. The provider is mounted ONCE in src/app/_layout.tsx,
// above the Stack, so every screen shares the same cart and it survives
// navigation. (A provider inside one screen would reset when that screen unmounts.)

type CartContextValue = {
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  decrementQuantity: (productId: string) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getProductCount: (productId: string) => number;
  totalItems: number; // derived: sum of counts
  totalAmount: number; // derived: sum of price × count
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]); // in memory only

  // Functional update: React passes the LATEST state, so rapid presses never
  // work from a stale copy.
  const addToCart = (product: Product) => setCartItems((prev) => addItem(prev, product));
  const decrementQuantity = (productId: string) =>
    setCartItems((prev) => decrementItem(prev, productId));
  // A14 — row removal and clearing live here, not in list items.
  const removeFromCart = (productId: string) =>
    setCartItems((prev) => removeItem(prev, productId));
  const clearCart = () => setCartItems([]);
  const getProductCount = (productId: string) => getCount(cartItems, productId);
  // A13 — totals are DERIVED on every render from cartItems (single source of
  // truth). A separate useState for totals could disagree with the rows.
  const { totalItems, totalAmount } = getTotals(cartItems);

  return (
    <CartContext.Provider value={{
        cartItems,
        addToCart,
        decrementQuantity,
        removeFromCart,
        clearCart,
        getProductCount,
        totalItems,
        totalAmount,
      }}>
      {children}
    </CartContext.Provider>
  );
}

/** Typed access to the cart; fails loudly if a screen is outside the provider. */
export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside <CartProvider>.');
  return value;
}
