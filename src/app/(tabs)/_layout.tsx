import AppTabs from '@/components/app-tabs';

// A3 — the (tabs) group keeps the existing native tab navigator (Home + Explore).
// Group folders in parentheses do not appear in the URL, so Home is still "/".
export default function TabLayout() {
  return <AppTabs />;
}
