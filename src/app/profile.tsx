import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { classifyAuthFailure, toProfileView, type ProfileView } from '@/lib/profile';
import { supabase, supabaseConfigError } from '../../utils/supabase';

// A18 — protected profile.
// 1. getSession: is there a local session at all? No → replace route with /signup.
// 2. getUser: ask the AUTH SERVER who this token belongs to (a stored session
//    could be expired or revoked). Only a server-confirmed user is displayed.
// The route guard is UX only — database access is still enforced by RLS.

type ProfileState =
  | { status: 'checking' }
  | { status: 'redirecting' }
  | { status: 'ready'; profile: ProfileView }
  | { status: 'error'; kind: 'config' | 'expired' | 'network'; message: string };

export default function ProfileScreen() {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  // Each result is tagged with the attempt that produced it; a Retry shows
  // "checking" again and never re-displays the previous user's details.
  const [result, setResult] = useState<{ attempt: number; state: ProfileState } | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) return; // config error is derived during render
    let active = true; // no state updates after unmount
    const attempt = reloadKey;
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
  }, [reloadKey, router]);

  const state: ProfileState = supabaseConfigError
    ? { status: 'error', kind: 'config', message: supabaseConfigError }
    : result?.attempt === reloadKey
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
  link: { padding: 8 },
  linkText: { color: '#1B2A4A', fontWeight: '700' },
});
