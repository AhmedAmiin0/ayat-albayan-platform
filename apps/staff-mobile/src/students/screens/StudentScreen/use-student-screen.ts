import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ApiError } from '@ab/mobile-kit';
import { studentProfileQuery } from '@/students/profile-query';

export function useStudentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery(studentProfileQuery(id));
  return {
    query,
    student: query.data,
    notFound: query.error instanceof ApiError && query.error.status === 404,
    retry: () => void query.refetch(),
  };
}
