import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { interpretSignOut } from '../src/lib/sign-out.ts';

describe('A19 interpretSignOut', () => {
  test('no error, session gone → signed out', () => {
    assert.deepEqual(interpretSignOut(null, false), { kind: 'signed-out' });
  });

  test('server error but local session already removed → signed out, server unconfirmed', () => {
    assert.deepEqual(interpretSignOut({ message: 'Failed to fetch' }, false), { kind: 'signed-out-server-unconfirmed' });
  });

  test('session still present → failure, never claims success', () => {
    const out = interpretSignOut({ message: 'Storage unavailable' }, true);
    assert.equal(out.kind, 'failed');
    assert.match((out as { message: string }).message, /Storage unavailable/);
  });

  test('no error reported but session still present → still a failure', () => {
    assert.equal(interpretSignOut(null, true).kind, 'failed');
  });
});
