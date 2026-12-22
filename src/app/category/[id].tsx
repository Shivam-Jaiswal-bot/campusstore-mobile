import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProductCard from '@/components/ProductCard';
import { categories } from '@/data/categories';
import { products, type Product } from '@/data/products';

// A3 — ONE dynamic screen for every category (the [id] URL segment).
// A4 — shows only the products linked to that category via categoryId.
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  // find → one category (or undefined); filter → every matching product (possibly []).
  const category = categories.find((item) => item.id === id);
  const categoryProducts = products.filter((product) => product.categoryId === id);

  // Placeholder only: there is no cart state in this milestone.
  const handleAdd = (product: Product) => {
    Alert.alert('Cart coming soon', `${product.name} can't be added yet — the cart arrives later.`);
  };

  if (!category) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Category' }} />
        <View style={styles.content}>
          <Text style={styles.title}>Category not found</Text>
          <Text style={styles.subtitle}>
            We could not find a category with ID &quot;{id ?? 'unknown'}&quot;. Go back and pick
            one from Home.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: category.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{category.name}</Text>
        <Text style={styles.subtitle}>
          {categoryProducts.length} {categoryProducts.length === 1 ? 'item' : 'items'} on the shelf
        </Text>
        <View style={styles.grid}>
          {categoryProducts.map((product) => (
            <View key={product.id} style={styles.gridCell}>
              <ProductCard product={product} onAdd={handleAdd} />
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },
  content: {
    padding: 16,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1B2A4A',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#55627A',
  },
  grid: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  gridCell: {
    width: '48.5%',
  },
});
