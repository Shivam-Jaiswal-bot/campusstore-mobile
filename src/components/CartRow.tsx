import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from '@/lib/cart';
import type { CartItem } from '@/types/cart';
import type { Product } from '@/types/product';

type CartRowProps = {
  item: CartItem;
  // All changes go through cart-context callbacks; the row holds no cart state.
  onIncrement: (product: Product) => void;
  onDecrement: (productId: string) => void;
  onRemove: (productId: string) => void;
};

// A14 — one basket row: image, name, pack size, unit price, count and line total.
export default function CartRow({ item, onIncrement, onDecrement, onRemove }: CartRowProps) {
  const { product, count } = item;
  const [imageFailed, setImageFailed] = useState(false);
  const lineTotal = product.price * count;

  return (
    <View style={styles.row}>
      {imageFailed ? (
        <View style={[styles.image, styles.imageFallback]}>
          <Text style={styles.fallbackText}>{product.name.charAt(0)}</Text>
        </View>
      ) : (
        <Image
          source={{ uri: product.image }}
          style={styles.image}
          accessibilityIgnoresInvertColors
          onError={() => setImageFailed(true)}
        />
      )}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.meta}>
          {product.quantity} · {formatAmount(product.price)} each
        </Text>
        <View style={styles.controls}>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => onDecrement(product.id)}
              accessibilityRole="button"
              accessibilityLabel={`Decrease ${product.name}`}
              hitSlop={6}
              style={styles.stepButton}>
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.countText} accessibilityLabel={`${count} ${product.name} in cart`}>
              {count}
            </Text>
            <Pressable
              onPress={() => onIncrement(product)}
              accessibilityRole="button"
              accessibilityLabel={`Increase ${product.name}`}
              hitSlop={6}
              style={styles.stepButton}>
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
          <Text style={styles.lineTotal} accessibilityLabel={`Line total ${formatAmount(lineTotal)}`}>
            {formatAmount(lineTotal)}
          </Text>
        </View>
        <Pressable
          onPress={() => onRemove(product.id)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${product.name} from cart`}
          hitSlop={6}
          style={styles.removeButton}>
          <Text style={styles.removeText}>Remove</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE3EC',
    padding: 12,
  },
  image: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#E6ECF5' },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackText: { fontSize: 24, fontWeight: '800', color: '#1B2A4A' },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: '700', color: '#1B2A4A' },
  meta: { fontSize: 12, color: '#55627A' },
  controls: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#1B2A4A',
  },
  stepButton: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#F5B700', fontSize: 18, fontWeight: '800' },
  countText: { color: '#FFFFFF', fontWeight: '800', minWidth: 22, textAlign: 'center' },
  lineTotal: { fontSize: 16, fontWeight: '800', color: '#1B2A4A' },
  removeButton: { alignSelf: 'flex-start', paddingVertical: 2 },
  removeText: { color: '#B3261E', fontSize: 13, fontWeight: '700' },
});
