import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  hasErrors,
  normalizeAuthValues,
  validateAuthForm,
  type AuthFormValues,
} from '../src/lib/auth-validation.ts';

const valid: AuthFormValues = {
  fullName: 'Asha Rao',
  email: 'asha@college.edu',
  password: 'study-hard-8',
  confirmPassword: 'study-hard-8',
};

describe('A16 signup validation', () => {
  test('valid signup has no errors', () => {
    assert.equal(hasErrors(validateAuthForm('signup', valid)), false);
  });

  test('blank fields are all reported', () => {
    const errors = validateAuthForm('signup', { fullName: '  ', email: '', password: '', confirmPassword: '' });
    assert.deepEqual(Object.keys(errors).sort(), ['confirmPassword', 'email', 'fullName', 'password']);
  });

  for (const email of ['asha', 'asha@', 'asha@college', 'as ha@college.edu', '@college.edu']) {
    test(`malformed email "${email}" is blocked`, () => {
      assert.ok(validateAuthForm('signup', { ...valid, email }).email);
    });
  }

  test('7-character password blocked, 8 accepted (boundary)', () => {
    assert.ok(validateAuthForm('signup', { ...valid, password: '1234567', confirmPassword: '1234567' }).password);
    assert.equal(
      validateAuthForm('signup', { ...valid, password: '12345678', confirmPassword: '12345678' }).password,
      undefined,
    );
  });

  test('mismatched confirmation blocked', () => {
    assert.equal(validateAuthForm('signup', { ...valid, confirmPassword: 'different-8' }).confirmPassword, 'Passwords do not match.');
  });

  test('passwords are never trimmed: " secret12" ≠ "secret12"', () => {
    const errors = validateAuthForm('signup', { ...valid, password: ' secret12', confirmPassword: 'secret12' });
    assert.ok(errors.confirmPassword);
    assert.equal(normalizeAuthValues({ ...valid, password: '  pw  ' }).password, '  pw  ');
  });

  test('name and email are trimmed', () => {
    const v = normalizeAuthValues({ ...valid, fullName: '  Asha Rao ', email: ' asha@college.edu  ' });
    assert.equal(v.fullName, 'Asha Rao');
    assert.equal(v.email, 'asha@college.edu');
    assert.equal(hasErrors(validateAuthForm('signup', { ...valid, email: ' asha@college.edu ' })), false);
  });
});

describe('A16 sign-in validation', () => {
  test('sign-in needs only email + password (no name, no confirmation)', () => {
    const errors = validateAuthForm('signin', { fullName: '', email: 'asha@college.edu', password: 'x', confirmPassword: '' });
    assert.deepEqual(errors, {});
  });

  test('sign-in still blocks blank or malformed email and blank password', () => {
    const errors = validateAuthForm('signin', { fullName: '', email: 'nope', password: '', confirmPassword: '' });
    assert.deepEqual(Object.keys(errors).sort(), ['email', 'password']);
  });
});
