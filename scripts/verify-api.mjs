#!/usr/bin/env node
/**
 * A8 — Data API verification (no dependencies; Node 20.6+).
 *
 *   node --env-file=.env scripts/verify-api.mjs
 *
 * Uses ONLY the public project URL and publishable key (EXPO_PUBLIC_SUPABASE_URL,
 * EXPO_PUBLIC_SUPABASE_KEY), exactly like the mobile app and Postman. The key is
 * never printed. Checks public reads work and a guest write is denied.
 *
 * A20 — optional signed-in checks. Add a DISPOSABLE test account to .env:
 *   VERIFY_EMAIL=... VERIFY_PASSWORD=...
 * The script signs in through Supabase Auth and repeats the read + write checks
 * as the `authenticated` role. The password and access token are never printed.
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

// ---------- A20: authenticated role ----------
const email = process.env.VERIFY_EMAIL;
const password = process.env.VERIFY_PASSWORD;
if (email && password) {
  const login = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  });
  const session = await login.json().catch(() => null);
  const token = session?.access_token;
  record('Sign in test account (authenticated role)', login.status === 200 && Boolean(token),
    `HTTP ${login.status}`);

  if (token) {
    const authHeaders = { ...headers, Authorization: `Bearer ${token}` };
    const authGet = async (path) => {
      const res = await fetch(`${url}/rest/v1/${path}`, { headers: authHeaders });
      return { status: res.status, body: await res.json().catch(() => null) };
    };
    const deniedWrite = async (name, method, path, payload) => {
      const res = await fetch(`${url}/rest/v1/${path}`, {
        method,
        headers: { ...authHeaders, Prefer: 'return=representation' },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      // 401/403 = grant missing (expected). 200/201 with rows = a real write happened.
      record(name, res.status === 401 || res.status === 403,
        `HTTP ${res.status}${body?.code ? ` (${body.code})` : ''}`);
    };

    const authCats = await authGet('category?select=id&order=id');
    record('Signed-in user can read categories', authCats.status === 200 && authCats.body?.length >= 5,
      `HTTP ${authCats.status}, ${authCats.body?.length ?? 0} rows`);
    const authProds = await authGet('products?select=id,price&order=id');
    record('Signed-in user can read products', authProds.status === 200 && authProds.body?.length >= 15,
      `HTTP ${authProds.status}, ${authProds.body?.length ?? 0} rows`);

    const victim = authProds.body?.[0];
    if (victim) {
      await deniedWrite('PATCH product as signed-in user is denied', 'PATCH', `products?id=eq.${victim.id}`, { price: victim.price });
      await deniedWrite('DELETE product as signed-in user is denied', 'DELETE', `products?id=eq.${victim.id}`);
      await deniedWrite('INSERT product as signed-in user is denied', 'POST', 'products',
        { name: 'verify-api probe', price: 1, category_id: authCats.body?.[0]?.id, image: 'https://example.com/x.png', quantity: '1' });
      const after = await authGet(`products?select=id,price&id=eq.${victim.id}`);
      record('Product unchanged after signed-in write attempts', Number(after.body?.[0]?.price) === Number(victim.price),
        `${victim.price} → ${after.body?.[0]?.price}`);
    }
  }
} else {
  console.log('SKIP  signed-in checks (set VERIFY_EMAIL and VERIFY_PASSWORD for a disposable test account)');
}

const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed (key redacted).`);
process.exit(failed ? 1 : 0);
