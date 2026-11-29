import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { studentQuery } from '@/features/people/students/api';
import type { StudentRef } from '@ab/shared';

/** The picked candidate (the first until another is chosen) and its fetched profile. */
export function useDuplicateDialog(candidates: StudentRef[]) {
  const [pickedId, setPickedId] = useState('');
  const candidate = candidates.find((c) => c.id === pickedId) ?? candidates[0];
  const { data: profile } = useQuery({
    ...studentQuery(candidate?.id ?? ''),
    enabled: !!candidate,
  });
  const siblings = profile?.siblings ?? [];
  return { candidate, setPickedId, profile, siblings };
}
