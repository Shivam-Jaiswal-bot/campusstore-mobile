import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCart } from '@/context/CartContext';
import { formatAmount } from '@/lib/cart';

/** Height the bar occupies, so screens can reserve space under their content. */
export const FLOATING_CART_BAR_SPACE = 84;

type FloatingCartBarProps = {
  // Distance from the bottom edge (safe area + tab bar on tab screens).
  bottomOffset: number;
};

// A13 — reusable summary bar. Reads derived totals from the cart context and
// renders nothing at all when the basket is empty.
export default function FloatingCartBar({ bottomOffset }: FloatingCartBarProps) {
  const router = useRouter();
  const { totalItems, totalAmount } = useCart();

  if (totalItems === 0) return null;

  const itemLabel = `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`;

  return (
    <View style={[styles.wrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
      <Pressable
        onPress={() => router.push('/cart')}
        accessibilityRole="button"
        accessibilityLabel={`View cart: ${itemLabel}, ${formatAmount(totalAmount)}`}
        style={({ pressed }) => [styles.bar, pressed && styles.pressed]}>
        <View>
          <Text style={styles.items}>{itemLabel}</Text>
          <Text style={styles.amount}>{formatAmount(totalAmount)}</Text>
        </View>
        <Text style={styles.cta}>View Cart ›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  bar: {
    minHeight: 60,
    borderRadius: 14,
    backgroundColor: '#1B2A4A',
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  items: {
    color: '#AEB9CC',
    fontSize: 12,
    fontWeight: '600',
  },
  amount: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cta: {
    color: '#F5B700',
    fontSize: 16,
    fontWeight: '800',
  },
});
