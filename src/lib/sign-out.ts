// A19 — decide what a logout attempt actually achieved (unit-tested).
//
// supabase-js 2.121 `signOut({ scope: 'local' })` removes the session from this
// device BEFORE it asks the server to revoke the refresh token. So an error can
// come back even though this device is already signed out. We therefore judge
// the outcome by whether a local session still exists afterwards, not by the
// error alone — never claiming success that did not happen, and never claiming
// "still signed in" when the session is gone.

export type SignOutOutcome =
  | { kind: 'signed-out' }
  | { kind: 'signed-out-server-unconfirmed' } // device signed out; server revoke failed
  | { kind: 'failed'; message: string }; // still signed in on this device

export function interpretSignOut(error: { message?: string } | null | undefined, stillHasLocalSession: boolean): SignOutOutcome {
  if (stillHasLocalSession) {
    return {
      kind: 'failed',
      message: error?.message
        ? `Couldn't sign out: ${error.message}`
        : "Couldn't sign out. You are still signed in — please try again.",
    };
  }
  return error ? { kind: 'signed-out-server-unconfirmed' } : { kind: 'signed-out' };
}

export const SIGNED_OUT_UNCONFIRMED_NOTICE =
  "You're signed out on this device, but the server couldn't be reached to end the session everywhere. It will expire on its own.";
