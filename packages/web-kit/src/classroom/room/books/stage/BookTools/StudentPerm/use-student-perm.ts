import { useBookStatus } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { StudentPermProps } from './StudentPerm.types';

/** The leader's switch: the family side may highlight, point and mark while it is on. */
export function useStudentPerm({ room }: StudentPermProps) {
  const { leads, studentPerm } = useBookStatus(room.store);
  return {
    leads,
    on: studentPerm,
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
    allow: (on: boolean) => room.store.setStudentPerm(on),
  };
}
