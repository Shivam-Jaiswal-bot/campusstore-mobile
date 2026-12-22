import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { categories } from '@/data/categories';

// A3 — ONE dynamic screen for every category. The [id] segment of the URL
// arrives as a route parameter and drives what is shown.
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  // find returns the first match or undefined (unknown id such as /category/999).
  const category = categories.find((item) => item.id === id);

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      {/* Optional chaining + nullish fallback keep the title safe for unknown ids */}
      <Stack.Screen options={{ title: category?.name ?? 'Category' }} />

      {category ? (
        <View style={styles.content}>
          <Text style={styles.title}>{category.name}</Text>
          <Text style={styles.meta}>Category ID: {category.id}</Text>
          <View style={styles.placeholderCard}>
            <Text style={styles.placeholderTitle}>Products coming next</Text>
            <Text style={styles.placeholderText}>
              The {category.name.toLowerCase()} shelf is being stocked. Product listings arrive in
              the next milestone.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.content}>
          <Text style={styles.title}>Category not found</Text>
          <Text style={styles.placeholderText}>
            We could not find a category with ID &quot;{id ?? 'unknown'}&quot;. Go back and pick
            one from Home.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },
  content: {
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1B2A4A',
  },
  meta: {
    fontSize: 13,
    color: '#55627A',
  },
  placeholderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DDE3EC',
    borderLeftWidth: 4,
    borderLeftColor: '#F5B700',
    gap: 6,
  },
  placeholderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1B2A4A',
  },
  placeholderText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#55627A',
  },
});
