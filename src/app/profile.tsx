import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCart } from '@/context/CartContext';
import { classifyAuthFailure, toProfileView, type ProfileView } from '@/lib/profile';
import { interpretSignOut } from '@/lib/sign-out';
import { supabase, supabaseConfigError } from '../../utils/supabase';

// A18 — protected profile.
// 1. getSession: is there a local session at all? No → replace route with /signup.
// 2. getUser: ask the AUTH SERVER who this token belongs to (a stored session
//    could be expired or revoked). Only a server-confirmed user is displayed.
// The route guard is UX only — database access is still enforced by RLS.
// A19 — the check re-runs every time the screen gains focus (Back, deep link,
// returning from another screen), and the screen offers Sign out.

type ProfileState =
  | { status: 'checking' }
  | { status: 'redirecting' }
  | { status: 'ready'; profile: ProfileView }
  | { status: 'error'; kind: 'config' | 'expired' | 'network'; message: string };

export default function ProfileScreen() {
  const router = useRouter();
  const { clearCart } = useCart();
  const [reloadKey, setReloadKey] = useState(0);
  // Bumped on every focus; 0 means "not focused yet" (also during SSR).
  const [focusKey, setFocusKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  // State alone let two taps in the same frame both start a logout (observed:
  // 2 requests). A ref flips synchronously, so the second tap is ignored.
  const signOutInFlight = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setFocusKey((k) => k + 1);
    }, []),
  );
  // Each result is tagged with the attempt that produced it; a Retry shows
  // "checking" again and never re-displays the previous user's details.
  const [result, setResult] = useState<{ attempt: string; state: ProfileState } | null>(null);
  const attemptKey = `${reloadKey}:${focusKey}`;

  useEffect(() => {
    const client = supabase;
    if (!client || focusKey === 0) return; // config error is derived during render
    let active = true; // no state updates after unmount / blur
    const attempt = `${reloadKey}:${focusKey}`;
    const finish = (state: ProfileState) => {
      if (active) setResult({ attempt, state });
    };

    const check = async () => {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (!active) return;
      if (sessionError) {
        const kind = classifyAuthFailure(sessionError);
        return finish({ status: 'error', kind, message: describe(kind) });
      }
      if (!sessionData.session) {
        finish({ status: 'redirecting' });
        router.replace('/signup'); // guest: no private UI is ever rendered
        return;
      }

      const { data: userData, error: userError } = await client.auth.getUser();
      if (!active) return;
      if (userError || !userData.user) {
        const kind = userError ? classifyAuthFailure(userError) : 'expired';
        return finish({ status: 'error', kind, message: describe(kind) });
      }
      finish({ status: 'ready', profile: toProfileView(userData.user) });
    };

    check().catch((error: unknown) => {
      const kind = classifyAuthFailure(error);
      finish({ status: 'error', kind, message: describe(kind) });
    });

    return () => {
      active = false;
    };
  }, [reloadKey, focusKey, router]);

  const state: ProfileState = supabaseConfigError
    ? { status: 'error', kind: 'config', message: supabaseConfigError }
    : result?.attempt === attemptKey
      ? result.state
      : { status: 'checking' };

  if (state.status === 'checking' || state.status === 'redirecting') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator color="#1B2A4A" />
          <Text style={styles.muted}>Checking your session…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'error') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.centered} accessibilityRole="alert">
          <Text style={styles.stateTitle}>
            {state.kind === 'network'
              ? "Couldn't load your profile"
              : state.kind === 'expired'
                ? 'Please sign in again'
                : 'Profile unavailable'}
          </Text>
          <Text style={styles.muted}>{state.message}</Text>
          {state.kind === 'network' && (
            <PrimaryButton label="Retry" onPress={() => setReloadKey((k) => k + 1)} />
          )}
          {state.kind === 'expired' && (
            <PrimaryButton label="Sign In" onPress={() => router.replace('/signup')} />
          )}
          <Pressable
            onPress={() => router.navigate('/')}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            style={styles.link}>
            <Text style={styles.linkText}>Back to Home</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleSignOut = async () => {
    const client = supabase;
    if (!client || signOutInFlight.current) return;
    signOutInFlight.current = true;
    setSigningOut(true);
    setSignOutError(null);
    let outcome: ReturnType<typeof interpretSignOut>;
    try {
      let error: { message?: string } | null = null;
      try {
        ({ error } = await client.auth.signOut({ scope: 'local' }));
      } catch (thrown) {
        error = thrown instanceof Error ? thrown : { message: String(thrown) };
      }
      // Judge by what is actually left on this device (see src/lib/sign-out.ts).
      const { data } = await client.auth.getSession();
      outcome = interpretSignOut(error, Boolean(data.session));
    } catch {
      outcome = interpretSignOut(null, true); // cannot confirm → do not claim success
    } finally {
      signOutInFlight.current = false;
      setSigningOut(false);
    }
    if (outcome.kind === 'failed') {
      setSignOutError(outcome.message);
      return;
    }
    clearCart(); // the next shopper must not see this basket
    setResult({ attempt: attemptKey, state: { status: 'redirecting' } }); // drop user data
    router.replace(
      outcome.kind === 'signed-out-server-unconfirmed'
        ? { pathname: '/signup', params: { notice: 'signed-out-unconfirmed' } }
        : '/signup',
    );
  };

  const { profile } = state;
  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <View style={styles.content}>
        <View style={styles.avatar} accessibilityLabel={`Initials ${profile.initials}`}>
          <Text style={styles.avatarText}>{profile.initials}</Text>
        </View>
        <Text style={styles.name}>{profile.displayName}</Text>
        <Text style={styles.email}>{profile.email}</Text>

        <View style={styles.card}>
          <Row label="Email" value={profile.email} />
          <Row label="Member since" value={profile.memberSince} />
        </View>

        <PrimaryButton label="Continue shopping" onPress={() => router.navigate('/')} />

        <Pressable
          onPress={handleSignOut}
          disabled={signingOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          accessibilityState={{ disabled: signingOut, busy: signingOut }}
          style={({ pressed }) => [styles.signOut, (pressed || signingOut) && styles.pressed]}>
          {signingOut ? (
            <View style={styles.pendingRow}>
              <ActivityIndicator color="#B3261E" />
              <Text style={styles.signOutText}>Signing out…</Text>
            </View>
          ) : (
            <Text style={styles.signOutText}>Sign out</Text>
          )}
        </Pressable>

        {signOutError && (
          <Text style={styles.signOutError} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {signOutError}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

function describe(kind: 'expired' | 'network'): string {
  return kind === 'network'
    ? "Can't reach the server. Check your connection and try again."
    : 'Your session has expired or is no longer valid.';
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6FA' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  content: { padding: 24, alignItems: 'center', gap: 8 },
  muted: { fontSize: 14, color: '#55627A', textAlign: 'center' },
  stateTitle: { fontSize: 20, fontWeight: '800', color: '#1B2A4A', textAlign: 'center' },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1B2A4A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarText: { color: '#F5B700', fontSize: 32, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: '#1B2A4A' },
  email: { fontSize: 14, color: '#55627A' },
  card: {
    alignSelf: 'stretch',
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE3EC',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowLabel: { color: '#55627A', fontSize: 14 },
  rowValue: { color: '#1B2A4A', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  button: {
    alignSelf: 'stretch',
    marginTop: 8,
    backgroundColor: '#1B2A4A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.8 },
  signOut: {
    alignSelf: 'stretch',
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#B3261E',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: { color: '#B3261E', fontSize: 16, fontWeight: '800' },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  signOutError: {
    alignSelf: 'stretch',
    backgroundColor: '#FDECEA',
    borderRadius: 10,
    padding: 12,
    color: '#B3261E',
    fontSize: 14,
    fontWeight: '600',
  },
  link: { padding: 8 },
  linkText: { color: '#1B2A4A', fontWeight: '700' },
});
