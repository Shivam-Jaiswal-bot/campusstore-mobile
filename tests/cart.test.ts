// Unit tests for the pure cart logic (run: npm test). No React, no network.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  addItem,
  decrementItem,
  formatAmount,
  formatPrice,
  getCount,
  getTotals,
  removeItem,
} from '../src/lib/cart.ts';
import type { CartItem } from '../src/types/cart.ts';
import type { Product } from '../src/types/product.ts';

const product = (id: string, name: string, price: number): Product => ({
  id,
  name,
  price,
  image: 'https://placehold.co/1.png',
  category_id: '1',
  quantity: '1 unit',
});

const notebook = product('1', 'Notebook', 50);
const notebookOtherCategory = product('17', 'Notebook', 140); // same name, different id
const pen = product('2', 'Pen', 30);

describe('A11 addItem / getCount', () => {
  test('starts empty', () => {
    assert.equal(getCount([], notebook.id), 0);
  });

  test('adding the ₹50 notebook twice gives ONE row with count 2', () => {
    const cart = addItem(addItem([], notebook), notebook);
    assert.equal(cart.length, 1);
    assert.equal(cart[0].count, 2);
    assert.equal(getCount(cart, notebook.id), 2);
  });

  test('same display name, different id → two independent rows', () => {
    const cart = addItem(addItem([], notebook), notebookOtherCategory);
    assert.equal(cart.length, 2);
    assert.equal(getCount(cart, '1'), 1);
    assert.equal(getCount(cart, '17'), 1);
  });

  test('never mutates the previous state', () => {
    const first: CartItem[] = addItem([], notebook);
    const snapshot = structuredClone(first);
    const second = addItem(first, notebook);
    assert.notEqual(second, first); // new array reference
    assert.deepEqual(first, snapshot); // old array and rows unchanged
    assert.notEqual(second[0], first[0]); // updated row is a new object
  });

  test('untouched rows keep their identity', () => {
    const cart = addItem(addItem([], notebook), pen);
    const next = addItem(cart, pen);
    assert.equal(next[0], cart[0]); // notebook row reused as-is
  });
});

describe('A12 decrementItem', () => {
  test('ADD → 1 → plus → 2 → minus → 1 → minus → removed (ADD again)', () => {
    let cart: CartItem[] = addItem([], notebook);
    assert.equal(getCount(cart, notebook.id), 1);
    cart = addItem(cart, notebook);
    assert.equal(getCount(cart, notebook.id), 2);
    cart = decrementItem(cart, notebook.id);
    assert.equal(getCount(cart, notebook.id), 1);
    cart = decrementItem(cart, notebook.id);
    assert.equal(getCount(cart, notebook.id), 0);
    assert.equal(cart.length, 0); // row removed, not kept at zero
  });

  test('five rapid functional updates after the first ADD → 6', () => {
    // Simulates React applying queued functional updates in order.
    const queued = Array.from({ length: 5 }, () => (prev: CartItem[]) => addItem(prev, notebook));
    const cart = queued.reduce((state, update) => update(state), addItem([], notebook));
    assert.equal(getCount(cart, notebook.id), 6);
  });

  test('unknown id is a no-op and other rows are unchanged', () => {
    const cart = addItem(addItem([], notebook), pen);
    const next = decrementItem(cart, 'does-not-exist');
    assert.equal(next, cart); // same reference: nothing changed
    assert.deepEqual(next.map((i) => [i.product.id, i.count]), [['1', 1], ['2', 1]]);
  });

  test('decrement only touches the matching row', () => {
    const cart = addItem(addItem(addItem([], notebook), notebook), pen);
    const next = decrementItem(cart, notebook.id);
    assert.equal(getCount(next, notebook.id), 1);
    assert.equal(next[1], cart[1]); // pen row object reused
  });
});

describe('A13 getTotals / formatAmount', () => {
  test('two ₹50 notebooks + one ₹30 pen → 3 items, ₹130.00', () => {
    const cart = addItem(addItem(addItem([], notebook), notebook), pen);
    const { totalItems, totalAmount } = getTotals(cart);
    assert.equal(cart.length, 2); // 2 rows …
    assert.equal(totalItems, 3); // … but 3 units
    assert.equal(formatAmount(totalAmount), '₹130.00');
  });

  test('decrease notebook once → 2 items, ₹80.00', () => {
    const cart = decrementItem(addItem(addItem(addItem([], notebook), notebook), pen), notebook.id);
    const { totalItems, totalAmount } = getTotals(cart);
    assert.equal(totalItems, 2);
    assert.equal(formatAmount(totalAmount), '₹80.00');
  });

  test('remove all units → 0 items, ₹0.00 (bar hides at 0)', () => {
    let cart = addItem(addItem([], notebook), pen);
    cart = decrementItem(decrementItem(cart, notebook.id), pen.id);
    assert.deepEqual(getTotals(cart), { totalItems: 0, totalAmount: 0 });
  });

  test('decimal prices stay exact to two places', () => {
    const chai = product('9', 'Masala Chai', 12.5);
    const cart = addItem(addItem(addItem([], chai), chai), chai);
    assert.equal(formatAmount(getTotals(cart).totalAmount), '₹37.50');
  });
});

describe('A14 removeItem / totals across rows', () => {
  const coffee = product('6', 'Cold Coffee Can', 80);
  const peanuts = product('5', 'Roasted Peanuts', 25);
  const basket = (): CartItem[] => {
    let cart: CartItem[] = [];
    for (let i = 0; i < 2; i++) cart = addItem(cart, coffee);
    for (let i = 0; i < 3; i++) cart = addItem(cart, peanuts);
    return cart;
  };

  test('₹80 × 2 and ₹25 × 3 → 2 rows, 5 units, ₹235.00', () => {
    const cart = basket();
    assert.equal(cart.length, 2);
    assert.deepEqual(getTotals(cart), { totalItems: 5, totalAmount: 235 });
  });

  test('remove the ₹80 row → ₹75.00 remains, peanuts untouched', () => {
    const cart = basket();
    const next = removeItem(cart, coffee.id);
    assert.equal(next.length, 1);
    assert.equal(next[0], cart[1]); // the peanuts row object itself is unchanged
    assert.equal(formatAmount(getTotals(next).totalAmount), '₹75.00');
  });

  test('removing an unknown id is a no-op', () => {
    const cart = basket();
    assert.equal(removeItem(cart, 'nope'), cart);
  });
});

describe('A15 robustness', () => {
  test('shelf price shows paise with two decimals (was "₹12.5")', () => {
    assert.equal(formatPrice(12.5), '₹12.50');
    assert.equal(formatPrice(60), '₹60');
    assert.equal(formatPrice(Number('99.90')), '₹99.90'); // numeric(10,2) may arrive as a string
  });

  test('re-adding after clear starts a fresh row at 1', () => {
    let cart = addItem(addItem([], notebook), notebook);
    cart = []; // clearCart
    cart = addItem(cart, notebook);
    assert.deepEqual(cart.map((i) => [i.product.id, i.count]), [['1', 1]]);
  });

  test('long mixed session keeps rows, units and totals consistent', () => {
    let cart: CartItem[] = [];
    const ops: [string, Product][] = [
      ['add', notebook], ['add', pen], ['add', notebook], ['dec', pen],
      ['add', notebookOtherCategory], ['add', pen], ['dec', notebook], ['add', pen],
    ];
    for (const [op, p] of ops) cart = op === 'add' ? addItem(cart, p) : decrementItem(cart, p.id);
    const totals = getTotals(cart);
    const units = cart.reduce((n, i) => n + i.count, 0);
    assert.equal(new Set(cart.map((i) => i.product.id)).size, cart.length); // no duplicate rows
    assert.ok(cart.every((i) => i.count > 0)); // no zero-count rows
    assert.equal(totals.totalItems, units);
    assert.equal(totals.totalAmount, 1 * 50 + 2 * 30 + 1 * 140);
  });
});
