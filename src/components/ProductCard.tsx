import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatPrice } from '@/lib/cart';
import type { Product } from '@/types/product';

type ProductCardProps = {
  product: Product;
  // A12 — units of this product in the shared cart. Passed in from context by
  // the screen; the card keeps NO count state of its own.
  count: number;
  // Typed callbacks: the card reports WHICH product changed; the cart decides how.
  onAdd: (product: Product) => void;
  onDecrement: (productId: string) => void;
};

export default function ProductCard({ product, count, onAdd, onDecrement }: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <View style={styles.card}>
      {imageFailed ? (
        <View style={[styles.image, styles.imageFallback]}>
          <Text style={styles.fallbackText}>{product.name.charAt(0)}</Text>
        </View>
      ) : (
        <Image
          source={{ uri: product.image }}
          style={styles.image}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          onError={() => setImageFailed(true)}
        />
      )}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.quantity}>{product.quantity}</Text>
        <Text style={styles.price}>{formatPrice(product.price)}</Text>
        <View style={styles.footer}>
          {count === 0 ? (
            <Pressable
              onPress={() => onAdd(product)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name}`}
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
              <Text style={styles.addText}>ADD</Text>
            </Pressable>
          ) : (
            <View style={styles.stepper}>
              <Pressable
                onPress={() => onDecrement(product.id)}
                accessibilityRole="button"
                accessibilityLabel={`Decrease ${product.name}`}
                hitSlop={6}
                style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text
                style={styles.countText}
                accessibilityLabel={`${count} ${product.name} in cart`}
                accessibilityLiveRegion="polite">
                {count}
              </Text>
              <Pressable
                onPress={() => onAdd(product)}
                accessibilityRole="button"
                accessibilityLabel={`Increase ${product.name}`}
                hitSlop={6}
                style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE3EC',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#E6ECF5',
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1B2A4A',
  },
  body: {
    padding: 10,
    gap: 4,
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B2A4A',
    minHeight: 36, // reserve two lines so cards in a row line up
  },
  quantity: {
    fontSize: 12,
    color: '#55627A',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1B2A4A',
  },
  // ADD and the stepper share the same full-width footprint, so swapping them
  // never changes the card height (works on narrow two-column cards).
  addButton: {
    height: 36,
    borderWidth: 1.5,
    borderColor: '#1B2A4A',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8E1',
  },
  stepper: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    backgroundColor: '#1B2A4A',
  },
  stepButton: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: '#F5B700',
    fontSize: 20,
    fontWeight: '800',
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    minWidth: 24,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  addText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1B2A4A',
  },
});
