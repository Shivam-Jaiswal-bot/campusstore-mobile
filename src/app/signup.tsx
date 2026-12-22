import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { interpretAuthResponse, friendlyAuthError } from '@/lib/auth-result';
import { SIGNED_OUT_UNCONFIRMED_NOTICE } from '@/lib/sign-out';
import {
  hasErrors,
  normalizeAuthValues,
  validateAuthForm,
  type AuthFormErrors,
  type AuthFormValues,
  type AuthMode,
} from '@/lib/auth-validation';
import { supabase, supabaseConfigError } from '../../utils/supabase';

const EMPTY_FORM: AuthFormValues = { fullName: '', email: '', password: '', confirmPassword: '' };

// A16 — one account screen with two modes. All inputs are controlled; the mode
// decides which fields exist and which rules apply.
// A17 — valid forms are sent to Supabase Auth; only a real session signs in.
export default function AccountScreen() {
  const router = useRouter();
  const { notice: noticeParam } = useLocalSearchParams<{ notice?: string }>();
  const [mode, setMode] = useState<AuthMode>('signup');
  const [values, setValues] = useState<AuthFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<AuthFormErrors>({});
  // A19: an honest message after a logout whose server step failed.
  const [notice, setNotice] = useState<string | null>(
    noticeParam === 'signed-out-unconfirmed' ? SIGNED_OUT_UNCONFIRMED_NOTICE : null,
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // A ref flips synchronously, so a second tap in the same frame is ignored
  // even before React re-renders with pending = true.
  const inFlight = useRef(false);

  const isSignup = mode === 'signup';

  // A20 robustness fix: a signed-in user who reaches this screen (deep link,
  // old history entry) is sent to their profile. Previously they could sign in
  // as a DIFFERENT account without logging out, so the first shopper's basket
  // carried over to the second account. Switching accounts now always goes
  // through Sign out, which clears the basket.
  useFocusEffect(
    useCallback(() => {
      const client = supabase;
      if (!client) return;
      let active = true;
      client.auth.getSession().then(({ data }) => {
        if (active && data.session && !inFlight.current) router.replace('/profile');
      });
      return () => {
        active = false;
      };
    }, [router]),
  );

  const setField = (field: keyof AuthFormValues) => (text: string) => {
    setValues((prev) => ({ ...prev, [field]: text }));
    setNotice(null);
    setAuthError(null);
  };

  const clearPasswords = () => setValues((prev) => ({ ...prev, password: '', confirmPassword: '' }));

  const switchMode = (next: AuthMode) => {
    if (next === mode || pending) return;
    setMode(next);
    // Never carry a password or stale error from one mode into the other.
    setValues((prev) => ({ ...prev, password: '', confirmPassword: '' }));
    setErrors({});
    setNotice(null);
    setAuthError(null);
  };

  const handleSubmit = async () => {
    if (inFlight.current) return; // duplicate press while a request is pending
    const nextErrors = validateAuthForm(mode, values);
    setErrors(nextErrors);
    setNotice(null);
    setAuthError(null);
    if (hasErrors(nextErrors)) return;

    const client = supabase;
    if (!client) {
      setAuthError(supabaseConfigError);
      return;
    }

    const { fullName, email, password } = normalizeAuthValues(values);
    inFlight.current = true;
    setPending(true);
    try {
      // Passwords go only to Supabase Auth — never into our own tables or logs.
      const response = isSignup
        ? await client.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
        : await client.auth.signInWithPassword({ email, password });

      const outcome = interpretAuthResponse(response);
      if (outcome.kind === 'signed-in') {
        clearPasswords();
        router.replace('/profile');
      } else if (outcome.kind === 'confirmation-required') {
        clearPasswords();
        setNotice(
          'Account created, but this project requires email confirmation. Confirm your email, then sign in. You are not signed in yet.',
        );
      } else {
        setAuthError(outcome.message);
      }
    } catch (error) {
      setAuthError(friendlyAuthError(error)); // e.g. offline
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: isSignup ? 'Create account' : 'Sign in' }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <Text style={styles.title}>{isSignup ? 'Join CampusStore' : 'Welcome back'}</Text>
          <Text style={styles.subtitle}>
            {isSignup
              ? 'Create an account to keep your campus profile handy.'
              : 'Sign in with your email and password.'}
          </Text>

          {/* Mode switch */}
          <View style={styles.segment} accessibilityRole="tablist">
            {(['signup', 'signin'] as const).map((option) => (
              <Pressable
                key={option}
                onPress={() => switchMode(option)}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === option }}
                accessibilityLabel={option === 'signup' ? 'Create account mode' : 'Sign in mode'}
                style={[styles.segmentButton, mode === option && styles.segmentActive]}>
                <Text style={[styles.segmentText, mode === option && styles.segmentTextActive]}>
                  {option === 'signup' ? 'Create account' : 'Sign in'}
                </Text>
              </Pressable>
            ))}
          </View>

          {isSignup && (
            <Field
              label="Full name"
              value={values.fullName}
              onChangeText={setField('fullName')}
              error={errors.fullName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              placeholder="Asha Rao"
            />
          )}
          <Field
            label="Email"
            value={values.email}
            onChangeText={setField('email')}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            placeholder="name@college.edu"
          />
          <Field
            label="Password"
            value={values.password}
            onChangeText={setField('password')}
            error={errors.password}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            textContentType={isSignup ? 'newPassword' : 'password'}
            placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
          />
          {isSignup && (
            <Field
              label="Confirm password"
              value={values.confirmPassword}
              onChangeText={setField('confirmPassword')}
              error={errors.confirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="Repeat your password"
            />
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={pending}
            accessibilityRole="button"
            accessibilityLabel={isSignup ? 'Create account' : 'Sign in'}
            accessibilityState={{ disabled: pending, busy: pending }}
            style={({ pressed }) => [
              styles.submit,
              pressed && styles.pressed,
              pending && styles.submitPending,
            ]}>
            {pending ? (
              <View style={styles.pendingRow}>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={styles.submitText}>
                  {isSignup ? 'Creating account…' : 'Signing in…'}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitText}>{isSignup ? 'Create account' : 'Sign in'}</Text>
            )}
          </Pressable>

          {authError && (
            <Text style={styles.authError} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {authError}
            </Text>
          )}

          {notice && (
            <Text style={styles.notice} accessibilityLiveRegion="polite">
              {notice}
            </Text>
          )}

          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="button"
            accessibilityLabel="Back to shopping"
            style={styles.backLink}>
            <Text style={styles.backText}>‹ Back to shopping</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string };

function Field({ label, error, ...inputProps }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor="#8A94A6"
        style={[styles.input, error && styles.inputError]}
      />
      {error && (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6FA' },
  flex: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: '#1B2A4A' },
  subtitle: { fontSize: 14, color: '#55627A', marginTop: -6 },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#E6ECF5',
    borderRadius: 12,
    padding: 4,
  },
  segmentButton: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: '#1B2A4A' },
  segmentText: { fontWeight: '700', color: '#1B2A4A' },
  segmentTextActive: { color: '#F5B700' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: '#1B2A4A' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE3EC',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1B2A4A',
  },
  inputError: { borderColor: '#B3261E' },
  error: { color: '#B3261E', fontSize: 13 },
  submit: {
    marginTop: 6,
    backgroundColor: '#1B2A4A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  submitPending: { opacity: 0.7 },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  authError: {
    backgroundColor: '#FDECEA',
    borderRadius: 10,
    padding: 12,
    color: '#B3261E',
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: { opacity: 0.8 },
  notice: {
    backgroundColor: '#FFF8E1',
    borderRadius: 10,
    padding: 12,
    color: '#1B2A4A',
    fontSize: 14,
  },
  backLink: { alignSelf: 'center', padding: 8 },
  backText: { color: '#1B2A4A', fontWeight: '700' },
});
