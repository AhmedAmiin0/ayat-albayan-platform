import type { StudentListItemView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { useHolds } from '@ab/mobile-kit';

/** «اختر معلمة»: today's change of teacher, or her file while she has no package to change. */
export function useWomanChoice() {
  const mayChange = useHolds('students.change_teacher');
  const [girlId, setGirlId] = useState<string | null>(null);
  const choose = (girl: StudentListItemView) =>
    girl.package_remaining === null ? router.push(`/students/${girl.id}`) : setGirlId(girl.id);
  return { girlId, choose: mayChange ? choose : undefined, close: () => setGirlId(null) };
}
