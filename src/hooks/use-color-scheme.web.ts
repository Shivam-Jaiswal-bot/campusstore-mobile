import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

// Nothing to subscribe to: "has hydrated" never changes after the first client render.
const subscribe = () => () => {};

/**
 * Web is server-rendered (app.json → web.output "server"), and the server
 * cannot know the visitor's colour scheme. Return 'light' for the server render
 * AND the first client (hydration) render so the HTML matches, then the real
 * scheme. useSyncExternalStore gives the server/client split without calling
 * setState inside an effect.
 */
export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    subscribe,
    () => true, // client snapshot
    () => false, // server + hydration snapshot
  );
  const colorScheme = useRNColorScheme();
  return hasHydrated ? colorScheme : 'light';
}
