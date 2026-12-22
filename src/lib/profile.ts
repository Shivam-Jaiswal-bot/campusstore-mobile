// A18 — pure helpers for the profile screen (unit-tested).
// user_metadata is user-editable: use it for DISPLAY only, never to decide access.

export type ProfileView = {
  displayName: string;
  email: string;
  initials: string;
  memberSince: string;
};

type UserLike = {
  email?: string | null;
  created_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

export function initialsFor(name: string, email: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (email.trim()[0] ?? '?').toUpperCase();
}

export function formatMemberSince(createdAt: string | null | undefined): string {
  if (!createdAt) return 'Unknown';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function toProfileView(user: UserLike): ProfileView {
  const rawName = user.user_metadata?.full_name;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const email = user.email?.trim() || 'No email on file';
  return {
    displayName: name || 'CampusStore member', // safe fallback when metadata is missing
    email,
    initials: initialsFor(name, user.email ?? ''),
    memberSince: formatMemberSince(user.created_at),
  };
}

export type AuthFailureKind = 'expired' | 'network';

/** Classify a getSession/getUser failure so the UI can offer Sign In vs Retry. */
export function classifyAuthFailure(error: { name?: string; status?: number; message?: string } | unknown): AuthFailureKind {
  const e = (error ?? {}) as { name?: string; status?: number; message?: string };
  if (e.name === 'AuthRetryableFetchError' || /fetch|network|timed? ?out/i.test(e.message ?? '') || (e.status ?? 0) >= 500)
    return 'network';
  return 'expired'; // 401/403, missing/invalid session, bad JWT…
}
