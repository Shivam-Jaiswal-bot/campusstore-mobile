import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProductCard from '@/components/ProductCard';
import { useCart } from '@/context/CartContext';
import { toCategory, type Category, type CategoryRow } from '@/types/category';
import { toProduct, type Product, type ProductRow } from '@/types/product';
import { supabase, supabaseConfigError } from '../../../utils/supabase';

// A3  — ONE dynamic screen for every category (the [id] URL segment).
// A5  — FlatList two-column grid, distinct empty and not-found states.
// A10 — category + products come live from Supabase, filtered on the server.
// A11 — ADD puts the product in the shared cart (CartContext).
// A12 — cards show ADD or a −/count/+ stepper driven by the context count.

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | { status: 'ready'; category: Category; products: Product[] };

// Layout-only filler so an odd last card keeps half width. Never a real product.
type GridItem = { kind: 'product'; product: Product } | { kind: 'spacer'; id: string };

// Database ids are positive integers; anything else can't exist.
const isValidId = (value: string | undefined): value is string => !!value && /^\d+$/.test(value);

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, decrementQuantity, getProductCount, cartItems } = useCart();
  const [reloadKey, setReloadKey] = useState(0);

  // The result remembers WHICH request produced it. When the route id (or the
  // retry counter) changes, the old result no longer matches, so the screen
  // shows loading instead of the previous category's stale products.
  const requestKey = `${id}:${reloadKey}`;
  const [result, setResult] = useState<{ key: string; state: LoadState } | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client || !isValidId(id)) return; // handled during render below

    let active = true; // ignore responses that arrive after id change/unmount
    const key = `${id}:${reloadKey}`;

    const load = async () => {
      // Two independent queries → run them in parallel.
      const [categoryRes, productsRes] = await Promise.all([
        client.from('category').select('id, name, image').eq('id', id).maybeSingle(),
        client
          .from('products')
          .select('id, name, image, quantity, price, category_id')
          .eq('category_id', id) // filtered by the server, not in JavaScript
          .order('id', { ascending: true }),
      ]);
      if (!active) return;

      const error = categoryRes.error ?? productsRes.error;
      if (error) {
        setResult({ key, state: { status: 'error', message: error.message || 'Request failed.' } });
      } else if (!categoryRes.data) {
        // maybeSingle → null (not an error) when no row matches.
        setResult({ key, state: { status: 'not-found' } });
      } else {
        setResult({
          key,
          state: {
            status: 'ready',
            category: toCategory(categoryRes.data as CategoryRow),
            products: ((productsRes.data ?? []) as ProductRow[]).map(toProduct),
          },
        });
      }
    };

    load().catch((err: unknown) => {
      if (!active) return;
      const message = err instanceof Error ? err.message : 'Network request failed.';
      setResult({ key, state: { status: 'error', message } });
    });

    return () => {
      active = false;
    };
  }, [id, reloadKey]); // refetch whenever the route id changes (or on Retry)

  // Derive what to show. Config and id problems need no request at all.
  const state: LoadState = supabaseConfigError
    ? { status: 'error', message: supabaseConfigError }
    : !isValidId(id)
      ? { status: 'not-found' }
      : result?.key === requestKey
        ? result.state
        : { status: 'loading' };

  if (state.status === 'loading') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Loading…' }} />
        <View style={styles.centered}>
          <ActivityIndicator color="#1B2A4A" />
          <Text style={styles.stateText}>Loading products…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'error') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Category' }} />
        <View style={styles.centered} accessibilityRole="alert">
          <Text style={styles.stateIcon}>!</Text>
          <Text style={styles.stateTitle}>Couldn&apos;t load this category</Text>
          <Text style={styles.stateText}>{state.message}</Text>
          {!supabaseConfigError && (
            <Pressable
              onPress={() => setReloadKey((k) => k + 1)}
              accessibilityRole="button"
              accessibilityLabel="Retry loading this category"
              style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
              <Text style={styles.stateButtonText}>Retry</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'not-found') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Not found' }} />
        <View style={styles.centered}>
          <Text style={styles.stateIcon}>?</Text>
          <Text style={styles.stateTitle}>Category not found</Text>
          <Text style={styles.stateText}>
            There is no category with ID &quot;{id ?? 'unknown'}&quot;. It may have been removed or
            the link is wrong.
          </Text>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="button"
            accessibilityLabel="Go back to Home"
            style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
            <Text style={styles.stateButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const { category, products } = state;
  const gridItems: GridItem[] = products.map((product) => ({ kind: 'product', product }));
  if (products.length % 2 === 1) gridItems.push({ kind: 'spacer', id: '__layout-spacer__' });

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: category.name }} />
      <FlatList
        data={gridItems}
        keyExtractor={(item) => (item.kind === 'product' ? item.product.id : item.id)}
        numColumns={2}
        // The counts shown on cards live in context, not in `data`. extraData is
        // FlatList's documented way to say "rows also depend on this", so rows
        // refresh even if renderItem is memoized (e.g. by the React Compiler).
        extraData={cartItems}
        renderItem={({ item }) =>
          item.kind === 'product' ? (
            <View style={styles.gridCell}>
              <ProductCard
                product={item.product}
                count={getProductCount(item.product.id)}
                onAdd={addToCart}
                onDecrement={decrementQuantity}
              />
            </View>
          ) : (
            // Invisible, non-interactive cell that only occupies the empty column.
            <View
              style={styles.gridCell}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          )
        }
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{category.name}</Text>
            {/* Count comes from real products, never the layout spacer */}
            <Text style={styles.subtitle}>
              {products.length} {products.length === 1 ? 'item' : 'items'} on the shelf
            </Text>
            {/* TEMPORARY (A11 testing aid): rows in the shared cart. Replaced by the
                floating cart bar in A13. */}
            <Text style={styles.cartDebug} accessibilityLabel={`${cartItems.length} rows in cart`}>
              Cart rows: {cartItems.length} · units:{' '}
              {cartItems.map((item) => `${item.product.name} ×${item.count}`).join(', ') || 'none'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.stateTitle}>Nothing on this shelf yet</Text>
            <Text style={styles.stateText}>
              {category.name} is a real category, but it has no products right now. Check back
              after the next restock.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },
  listContent: {
    padding: 16,
    rowGap: 12,
    flexGrow: 1,
  },
  columnWrapper: {
    gap: 12,
  },
  // flex: 1 shares the row equally; the spacer keeps an odd last card at half width.
  gridCell: {
    flex: 1,
  },
  header: {
    gap: 4,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1B2A4A',
  },
  subtitle: {
    fontSize: 14,
    color: '#55627A',
  },
  cartDebug: {
    fontSize: 12,
    color: '#1B2A4A',
    backgroundColor: '#FFF8E1',
    padding: 6,
    borderRadius: 6,
  },
  emptyBox: {
    marginTop: 24,
    padding: 20,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE3EC',
    alignItems: 'center',
    gap: 8,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  stateIcon: {
    fontSize: 40,
    fontWeight: '800',
    color: '#F5B700',
  },
  stateTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1B2A4A',
    textAlign: 'center',
  },
  stateText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#55627A',
    textAlign: 'center',
  },
  stateButton: {
    marginTop: 8,
    backgroundColor: '#1B2A4A',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  stateButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
