import { useLocalSearchParams } from 'expo-router';
import { AutomationScreen } from '@/inbox';

export default function AutomationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AutomationScreen id={id} />;
}
