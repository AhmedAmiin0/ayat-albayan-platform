import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ApiError, pathKey, useIsAdmin } from '@ab/mobile-kit';
import { teachers } from '@/more/teachers/teacher-calls';

export function useTeacherDetailScreen() {
  const { id = '', status } = useLocalSearchParams<{ id?: string; status?: string }>();
  const teacher = useQuery({
    queryKey: pathKey(`/teachers/${id}`),
    queryFn: () => teachers.get(id),
  });
  return {
    teacher,
    status,
    admin: useIsAdmin(),
    missing: teacher.error instanceof ApiError && teacher.error.status === 404,
    back: () => router.back(),
    open: (path: string) => router.push(path),
  };
}
