// A17 — turn a Supabase Auth SDK response into what the UI should do.
// Kept pure (no SDK import) so the rules are unit-tested.
//
// Key rule: a USER object is not a SESSION. Signup can create a user while
// email confirmation is still pending; only a real session means "signed in".

export type AuthOutcome =
  | { kind: 'signed-in' }
  | { kind: 'confirmation-required' }
  | { kind: 'error'; message: string };

type AuthLikeResponse = {
  data: { user: unknown | null; session: unknown | null } | null;
  error: { message?: string; name?: string; status?: number } | null;
};

export function interpretAuthResponse(response: AuthLikeResponse): AuthOutcome {
  if (response.error) return { kind: 'error', message: friendlyAuthError(response.error) };
  if (response.data?.session) return { kind: 'signed-in' };
  if (response.data?.user) return { kind: 'confirmation-required' };
  return { kind: 'error', message: 'The server did not confirm your account. Please try again.' };
}

/** Short, safe messages. Never echoes passwords or tokens. */
export function friendlyAuthError(error: { message?: string; name?: string; status?: number } | unknown): string {
  const e = (error ?? {}) as { message?: string; name?: string; status?: number };
  const message = e.message ?? '';
  if (e.name === 'AuthRetryableFetchError' || /fetch|network|timed? ?out/i.test(message) || e.status === 0)
    return "Can't reach the server. Check your connection and try again.";
  if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
  if (/already registered|already exists/i.test(message)) return 'An account with this email already exists. Try signing in.';
  if (/email not confirmed/i.test(message)) return 'Confirm your email address before signing in.';
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Wait a minute and try again.';
  return message || 'Something went wrong. Please try again.';
}
