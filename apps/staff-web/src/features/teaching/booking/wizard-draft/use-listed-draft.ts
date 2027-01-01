import { stillListed } from '@ab/client-core';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import { childrenOf } from '@/features/teaching/booking/draft/draft.children';
import { useTeachersForAll } from '@/features/teaching/booking/steps/slots/use-teachers-for-all';

/**
 * The draft as far as it still holds (R-OPEN-01): a teacher whom the list of the children leaves
 * out is picked no more, and his start goes with him. The typed draft keeps both, so they are
 * back once the child who left him out is taken out of the lesson.
 */
export function useListedDraft(draft: BookingDraft): BookingDraft {
  const { teacher, program, genderPref: gender } = draft;
  const children = teacher === null ? [] : childrenOf(draft);
  const { data } = useTeachersForAll({ children, program, gender });
  if (teacher === null || stillListed(teacher.id, data)) return draft;
  return { ...draft, teacher: null, startsAt: null, extra: [] };
}
