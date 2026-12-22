// Unit tests for the pure cart logic (run: npm test). No React, no network.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { addItem, getCount } from '../src/lib/cart.ts';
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
