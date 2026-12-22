import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCart } from '@/context/CartContext';
import { formatAmount } from '@/lib/cart';

// A13 — minimal /cart route so "View Cart" has a destination.
// The full interactive cart screen arrives in A14.
export default function CartScreen() {
  const { totalItems, totalAmount } = useCart();
  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Your cart</Text>
        <Text style={styles.text}>
          {totalItems} {totalItems === 1 ? 'item' : 'items'} · {formatAmount(totalAmount)}
        </Text>
        <Text style={styles.text}>The full cart screen is coming in the next milestone.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6FA' },
  content: { padding: 20, gap: 8 },
  title: { fontSize: 24, fontWeight: '800', color: '#1B2A4A' },
  text: { fontSize: 15, color: '#55627A' },
});
