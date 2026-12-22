import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { CartProvider } from '@/context/CartContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

SplashScreen.preventAutoHideAsync();

// A3 — root Stack. The tab group is one screen of this Stack, so detail
// screens such as /category/[id] are pushed on top of the tabs and get a
// native header with a Back button.
// A11 — CartProvider wraps the whole Stack ONCE, so every route shares one basket.
// A15 — colour scheme comes from the hydration-safe hook (fixes a web SSR mismatch).
export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <CartProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="category/[id]" options={{ title: 'Category' }} />
          <Stack.Screen name="cart" options={{ title: 'Your Cart' }} />
          <Stack.Screen name="signup" options={{ title: 'Account' }} />
          <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        </Stack>
      </ThemeProvider>
    </CartProvider>
  );
}
