import { useLocalSearchParams } from 'expo-router';

export function usePaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return { studentId: id };
}
