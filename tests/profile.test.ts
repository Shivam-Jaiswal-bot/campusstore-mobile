import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { classifyAuthFailure, formatMemberSince, initialsFor, toProfileView } from '../src/lib/profile.ts';

describe('A18 profile helpers', () => {
  test('initials from first + last name', () => {
    assert.equal(initialsFor('Asha Rao', 'asha@college.edu'), 'AR');
    assert.equal(initialsFor('  priya  k  sharma ', ''), 'PS');
    assert.equal(initialsFor('Madonna', ''), 'MA');
  });

  test('initials fall back to email, then "?"', () => {
    assert.equal(initialsFor('', 'zed@college.edu'), 'Z');
    assert.equal(initialsFor('', ''), '?');
  });

  test('missing metadata uses safe fallbacks', () => {
    const view = toProfileView({ email: 'zed@college.edu', created_at: null, user_metadata: {} });
    assert.deepEqual(view, {
      displayName: 'CampusStore member',
      email: 'zed@college.edu',
      initials: 'Z',
      memberSince: 'Unknown',
    });
  });

  test('non-string full_name is ignored', () => {
    assert.equal(toProfileView({ email: 'a@b.co', user_metadata: { full_name: 42 } }).displayName, 'CampusStore member');
  });

  test('real user is shown as-is', () => {
    const view = toProfileView({
      email: 'asha@college.edu',
      created_at: '2026-12-22T10:00:00Z',
      user_metadata: { full_name: 'Asha Rao' },
    });
    assert.equal(view.displayName, 'Asha Rao');
    assert.equal(view.initials, 'AR');
    assert.match(view.memberSince, /22 Dec 2026/);
  });

  test('invalid date → Unknown', () => {
    assert.equal(formatMemberSince('not-a-date'), 'Unknown');
  });

  test('classify failures: network vs expired session', () => {
    assert.equal(classifyAuthFailure({ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }), 'network');
    assert.equal(classifyAuthFailure({ status: 503, message: 'unavailable' }), 'network');
    assert.equal(classifyAuthFailure({ status: 403, message: 'invalid JWT' }), 'expired');
    assert.equal(classifyAuthFailure({ name: 'AuthSessionMissingError', message: 'Auth session missing!' }), 'expired');
  });
});
