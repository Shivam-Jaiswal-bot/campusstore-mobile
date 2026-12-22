import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProductCard from '@/components/ProductCard';
import { categories } from '@/data/categories';
import { products, type Product } from '@/data/products';

// A3 — ONE dynamic screen for every category (the [id] URL segment).
// A4 — only products whose categoryId matches are shown.
// A5 — FlatList two-column grid + distinct "empty category" and "not found" states.
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  // find → one category (or undefined); filter → every matching product (possibly []).
  const category = categories.find((item) => item.id === id);
  const categoryProducts = products.filter((product) => product.categoryId === id);

  // Placeholder only: there is no cart state in this milestone.
  const handleAdd = (product: Product) => {
    Alert.alert('Cart coming soon', `${product.name} can't be added yet — the cart arrives later.`);
  };

  // Invalid ID: a different view from a valid-but-empty category.
  if (!category) {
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
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back to Home"
            style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
            <Text style={styles.stateButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: category.name }} />
      <FlatList
        data={categoryProducts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        // renderItem receives { item, index, ... }; we only need the product.
        renderItem={({ item }) => (
          <View style={styles.gridCell}>
            <ProductCard product={item} onAdd={handleAdd} />
          </View>
        )}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{category.name}</Text>
            <Text style={styles.subtitle}>
              {categoryProducts.length} {categoryProducts.length === 1 ? 'item' : 'items'} on the
              shelf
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
    justifyContent: 'space-between',
  },
  // Fixed width (not flex: 1) so a lone last card keeps the same size as the others.
  gridCell: {
    width: '48.5%',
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
