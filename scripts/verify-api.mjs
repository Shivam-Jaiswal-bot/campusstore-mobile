#!/usr/bin/env node
/**
 * A8 — Data API verification (no dependencies; Node 20.6+).
 *
 *   node --env-file=.env scripts/verify-api.mjs
 *
 * Uses ONLY the public project URL and publishable key (EXPO_PUBLIC_SUPABASE_URL,
 * EXPO_PUBLIC_SUPABASE_KEY), exactly like the mobile app and Postman. The key is
 * never printed. Checks public reads work and a guest write is denied.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY (see .env.example).');
  process.exit(2);
}
if (/service_role|sb_secret_/i.test(key)) {
  console.error('Refusing to run: this looks like a secret/service-role key. Use the publishable key.');
  process.exit(2);
}

const headers = { apikey: key, 'Content-Type': 'application/json' };
const results = [];
const record = (name, pass, detail) => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

async function get(path) {
  const res = await fetch(`${url}/rest/v1/${path}`, { headers });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

const cats = await get('category?select=id,name&order=id');
record('GET all categories', cats.status === 200 && Array.isArray(cats.body) && cats.body.length >= 5,
  `HTTP ${cats.status}, ${Array.isArray(cats.body) ? cats.body.length : 0} rows`);

const prods = await get('products?select=id,name,price,category_id&order=id');
record('GET all products', prods.status === 200 && Array.isArray(prods.body) && prods.body.length >= 15,
  `HTTP ${prods.status}, ${Array.isArray(prods.body) ? prods.body.length : 0} rows`);

const catId = cats.body?.[0]?.id;
if (catId !== undefined) {
  const filtered = await get(`products?select=id,name,category_id&category_id=eq.${catId}`);
  const ok = filtered.status === 200 && Array.isArray(filtered.body) && filtered.body.length > 0 &&
    filtered.body.every((p) => p.category_id === catId);
  record(`GET products filtered by category_id=eq.${catId}`, ok,
    `HTTP ${filtered.status}, ${filtered.body?.length ?? 0} rows, all match: ${ok}`);
}

const cheap = await get('products?select=name,price&price=lt.100&order=price.asc');
const prices = Array.isArray(cheap.body) ? cheap.body.map((p) => Number(p.price)) : [];
const sorted = prices.every((p, i) => p < 100 && (i === 0 || prices[i - 1] <= p));
record('GET products price < 100 sorted ascending', cheap.status === 200 && prices.length > 0 && sorted,
  `HTTP ${cheap.status}, prices: ${prices.join(', ')}`);

const target = prods.body?.[0];
if (target) {
  // No-op write: send the SAME price back. Even a harmless write must be denied.
  const res = await fetch(`${url}/rest/v1/products?id=eq.${target.id}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ price: target.price }),
  });
  const body = await res.json().catch(() => null);
  record('PATCH product price as guest is denied', res.status === 401 || res.status === 403,
    `HTTP ${res.status}${body?.code ? ` (${body.code}: ${body.message})` : ''}`);

  const after = await get(`products?select=id,price&id=eq.${target.id}`);
  record('Product unchanged after denied write', Number(after.body?.[0]?.price) === Number(target.price),
    `${target.name}: ${target.price} → ${after.body?.[0]?.price}`);
}

const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed (key redacted).`);
process.exit(failed ? 1 : 0);
