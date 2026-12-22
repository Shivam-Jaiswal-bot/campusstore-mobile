import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import CategoryCard from '@/components/CategoryCard';
import FloatingCartBar, { FLOATING_CART_BAR_SPACE } from '@/components/FloatingCartBar';
import { BottomTabInset } from '@/constants/theme';
import { useCart } from '@/context/CartContext';
import { toCategory, type Category, type CategoryRow } from '@/types/category';
import { supabase, supabaseConfigError } from '../../../utils/supabase';

// CampusStore Home.
// A1: static shell (SafeAreaView, header row, search, ScrollView).
// A2: controlled search + data-driven category grid.
// A3: category tap navigates to the dynamic /category/[id] route.
// A9: categories are fetched live from Supabase (no local fallback).
// A13: floating cart summary above the tab bar.
// A16: account entry in the header.
// A18: the account button opens the protected profile (guests are redirected to sign in).
export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { totalItems } = useCart();
  // Controlled input: React state is the single source of truth for the text.
  const [searchQuery, setSearchQuery] = useState('');
  const trimmedQuery = searchQuery.trim();

  // Live catalogue state. `loading` starts true only when a request will run.
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(supabase !== null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const client = supabase; // narrowed copy for use inside the async function
    if (!client) return; // missing config is rendered from supabaseConfigError
    // Guard against stale updates: if the screen unmounts (or a retry starts)
    // before the request finishes, the old response is ignored.
    let active = true;

    const loadCategories = async () => {
      const { data, error } = await client
        .from('category')
        .select('id, name, image') // only the fields the UI needs
        .order('id', { ascending: true });

      if (!active) return;
      if (error) {
        setRequestError(error.message || 'Could not load categories.');
        setCategories([]);
      } else {
        setCategories((data as CategoryRow[]).map(toCategory));
        setRequestError(null);
      }
      setLoading(false);
    };

    loadCategories().catch((err: unknown) => {
      if (!active) return;
      setRequestError(err instanceof Error ? err.message : 'Network request failed.');
      setCategories([]);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [reloadKey]); // runs once per mount, and again only when Retry is pressed

  const handleRetry = () => {
    setLoading(true);
    setRequestError(null);
    setReloadKey((key) => key + 1);
  };

  const errorMessage = supabaseConfigError ?? requestError;

  // router.push runs inside the press callback: navigation happens in response
  // to the user's tap, not during render.
  const handleCategoryPress = (category: Category) => {
    router.push({ pathname: '/category/[id]', params: { id: category.id } });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Header: brand on the left, campus location on the right (flexDirection: 'row') */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.brandBlock}>
            <Text style={styles.appName}>CampusStore</Text>
            <Text style={styles.tagline}>Ready for your next class</Text>
          </View>

          <View style={styles.locationBadge}>
            <Text style={styles.locationLabel}>Pickup at</Text>
            <Text style={styles.locationText}>Student Centre, Gate 2</Text>
          </View>

          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Account"
            hitSlop={8}
            style={({ pressed }) => [styles.accountButton, pressed && styles.pressed]}>
            <Text style={styles.accountIcon}>👤</Text>
          </Pressable>
        </View>

        {/* Search area — controlled (value + onChangeText) */}
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search notebooks, snacks, bottles, lamps..."
            placeholderTextColor="#7A8699"
            accessibilityLabel="Search campus essentials"
            returnKeyType="search"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {/* Clear button only exists while there is text */}
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={8}
              style={styles.clearButton}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          )}
        </View>
        {/* Preview only — results are not filtered yet (A2 scope). */}
        {trimmedQuery.length > 0 && (
          <Text style={styles.searchPreview} numberOfLines={1}>
            Searching for: {trimmedQuery}
          </Text>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          // Reserve room for the floating bar so the last content stays reachable.
          totalItems > 0 && { paddingBottom: BottomTabInset + FLOATING_CART_BAR_SPACE + 24 },
        ]}
        keyboardShouldPersistTaps="handled">
        {/* Shop by Category — title + intro only (cards arrive in A2) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Shop by Category</Text>
          <Text style={styles.sectionText}>
            Everything a student needs between lectures, labs and late-night study sessions —
            stationery, snacks, study gear, water bottles and hostel room essentials, all
            available on campus.
          </Text>
        </View>

        {/* Live grid: loading → error → empty → cards (fetched state only) */}
        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={COLORS.navy} />
            <Text style={styles.stateText}>Loading categories…</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.stateBox} accessibilityRole="alert">
            <Text style={styles.stateTitle}>Couldn&apos;t load categories</Text>
            <Text style={styles.stateText}>{errorMessage}</Text>
            {!supabaseConfigError && (
              <Pressable
                onPress={handleRetry}
                accessibilityRole="button"
                accessibilityLabel="Retry loading categories"
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            )}
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>No categories yet</Text>
            <Text style={styles.stateText}>
              The campus catalogue is empty. New categories appear here once the store adds them.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} onPress={handleCategoryPress} />
            ))}
          </View>
        )}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Browse first, shop smart</Text>
          <Text style={styles.infoText}>
            Tap a category to see what is stocked before you walk over to the store.
          </Text>
        </View>

        <View style={styles.hoursRow}>
          <View style={styles.hoursItem}>
            <Text style={styles.hoursLabel}>Opens</Text>
            <Text style={styles.hoursValue}>8:00 AM</Text>
          </View>
          <View style={styles.hoursItem}>
            <Text style={styles.hoursLabel}>Closes</Text>
            <Text style={styles.hoursValue}>10:00 PM</Text>
          </View>
          <View style={styles.hoursItem}>
            <Text style={styles.hoursLabel}>Days</Text>
            <Text style={styles.hoursValue}>Mon – Sat</Text>
          </View>
        </View>
      </ScrollView>
      <FloatingCartBar bottomOffset={insets.bottom + BottomTabInset + 8} />
    </SafeAreaView>
  );
}

const COLORS = {
  navy: '#1B2A4A',
  amber: '#F5B700',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  textDark: '#1B2A4A',
  textMuted: '#55627A',
  border: '#DDE3EC',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  brandBlock: {
    flex: 1,
  },
  appName: {
    color: COLORS.amber,
    fontSize: 26,
    fontWeight: '800',
  },
  tagline: {
    color: '#E6ECF5',
    fontSize: 14,
    marginTop: 2,
  },
  accountButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2C3E63',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountIcon: {
    fontSize: 18,
  },
  locationBadge: {
    flexShrink: 1,
    maxWidth: '40%',
    backgroundColor: '#2C3E63',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'flex-end',
  },
  locationLabel: {
    color: '#AEB9CC',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.textDark,
  },
  clearButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  clearText: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  searchPreview: {
    color: COLORS.amber,
    fontSize: 14,
    fontWeight: '600',
  },
  stateBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    textAlign: 'center',
  },
  stateText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 4,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
    paddingBottom: BottomTabInset + 24,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  sectionText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textMuted,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.amber,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textMuted,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  hoursItem: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hoursLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  hoursValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 2,
  },
});
