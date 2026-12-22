import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CartRow from '@/components/CartRow';
import { useCart } from '@/context/CartContext';
import { formatAmount } from '@/lib/cart';
import { confirmAction } from '@/lib/confirm';

// A14 — interactive cart. Every number on this screen is derived from the same
// cartItems array in CartContext, so rows, footer, floating bar and product
// cards always agree.
export default function CartScreen() {
  const router = useRouter();
  const {
    cartItems,
    addToCart,
    decrementQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    totalAmount,
  } = useCart();

  const handleClear = async () => {
    const confirmed = await confirmAction(
      'Clear cart?',
      `Remove all ${totalItems} ${totalItems === 1 ? 'item' : 'items'} from your cart?`,
      'Clear',
    );
    if (confirmed) clearCart(); // Cancel → nothing changes
  };

  if (cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>
            Add notebooks, snacks or study gear from any category and they will show up here.
          </Text>
          <Pressable
            onPress={() => router.navigate('/')}
            accessibilityRole="button"
            accessibilityLabel="Start shopping"
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>Start Shopping</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.product.id} // one row per unique product
        renderItem={({ item }) => (
          <CartRow
            item={item}
            onIncrement={addToCart}
            onDecrement={decrementQuantity}
            onRemove={removeFromCart}
          />
        )}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>
              {cartItems.length} {cartItems.length === 1 ? 'product' : 'products'} in your cart
            </Text>
            <Pressable
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear cart"
              hitSlop={8}>
              <Text style={styles.clearText}>Clear cart</Text>
            </Pressable>
          </View>
        }
      />
      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>
            {totalItems} {totalItems === 1 ? 'item' : 'items'}
          </Text>
          <Text style={styles.footerTotal} accessibilityLabel={`Cart total ${formatAmount(totalAmount)}`}>
            {formatAmount(totalAmount)}
          </Text>
        </View>
        <Text style={styles.footerNote}>Pay at the campus store counter</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6FA' },
  list: { padding: 16, gap: 12 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 18, fontWeight: '800', color: '#1B2A4A' },
  clearText: { color: '#B3261E', fontWeight: '700' },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#DDE3EC',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLabel: { fontSize: 13, color: '#55627A', fontWeight: '600' },
  footerTotal: { fontSize: 22, fontWeight: '800', color: '#1B2A4A' },
  footerNote: { fontSize: 12, color: '#55627A', maxWidth: '45%', textAlign: 'right' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  emptyIcon: { fontSize: 44 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#1B2A4A' },
  emptyText: { fontSize: 14, lineHeight: 20, color: '#55627A', textAlign: 'center' },
  primaryButton: {
    marginTop: 8,
    backgroundColor: '#1B2A4A',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.8 },
});
