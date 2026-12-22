// A16 — pure form validation for the account screen (unit-tested).
// Validation only decides whether a form is worth submitting. It is NOT
// authentication: only the auth server can say whether credentials are valid.

export type AuthMode = 'signup' | 'signin';

export type AuthFormValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type AuthFormErrors = Partial<Record<keyof AuthFormValues, string>>;

export const MIN_PASSWORD_LENGTH = 8;

// Reasonable shape check (something@something.tld, no spaces). The server
// remains the authority on whether the address is acceptable.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Name and email are trimmed; passwords are NEVER trimmed or altered. */
export function normalizeAuthValues(values: AuthFormValues): AuthFormValues {
  return { ...values, fullName: values.fullName.trim(), email: values.email.trim() };
}

export function validateAuthForm(mode: AuthMode, values: AuthFormValues): AuthFormErrors {
  const { fullName, email, password, confirmPassword } = normalizeAuthValues(values);
  const errors: AuthFormErrors = {};

  if (mode === 'signup' && !fullName) errors.fullName = 'Enter your full name.';

  if (!email) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address, like name@college.edu.';

  if (!password) errors.password = 'Enter your password.';
  else if (mode === 'signup' && password.length < MIN_PASSWORD_LENGTH)
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;

  // Sign-in never asks for a confirmation.
  if (mode === 'signup') {
    if (!confirmPassword) errors.confirmPassword = 'Confirm your password.';
    else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export const hasErrors = (errors: AuthFormErrors) => Object.keys(errors).length > 0;
