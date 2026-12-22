import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { friendlyAuthError, interpretAuthResponse } from '../src/lib/auth-result.ts';

const user = { id: 'u1' };
const session = { access_token: 'redacted' };

describe('A17 interpretAuthResponse', () => {
  test('user + session → signed in', () => {
    assert.deepEqual(interpretAuthResponse({ data: { user, session }, error: null }), { kind: 'signed-in' });
  });

  test('user WITHOUT session (email confirmation on) → never signed in', () => {
    assert.deepEqual(interpretAuthResponse({ data: { user, session: null }, error: null }), {
      kind: 'confirmation-required',
    });
  });

  test('no user, no session, no error → error (do not grant access)', () => {
    assert.equal(interpretAuthResponse({ data: { user: null, session: null }, error: null }).kind, 'error');
  });

  test('SDK error → error even if data is present', () => {
    const out = interpretAuthResponse({ data: { user, session }, error: { message: 'Invalid login credentials', status: 400 } });
    assert.deepEqual(out, { kind: 'error', message: 'Email or password is incorrect.' });
  });
});

describe('A17 friendlyAuthError', () => {
  test('offline / fetch failures', () => {
    assert.match(friendlyAuthError({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }), /reach the server/);
    assert.match(friendlyAuthError(new TypeError('Network request failed')), /reach the server/);
  });
  test('duplicate signup', () => {
    assert.match(friendlyAuthError({ message: 'User already registered' }), /already exists/);
  });
  test('unknown errors keep the server message', () => {
    assert.equal(friendlyAuthError({ message: 'Signups not allowed for this instance' }), 'Signups not allowed for this instance');
  });
});
