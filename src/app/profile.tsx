import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// A17 — TEMPORARY placeholder so a successful sign-in has somewhere to go.
// The real protected profile (session check + server-confirmed user) is A18.
export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Signed in</Text>
        <Text style={styles.text}>Your profile details arrive in the next milestone.</Text>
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
