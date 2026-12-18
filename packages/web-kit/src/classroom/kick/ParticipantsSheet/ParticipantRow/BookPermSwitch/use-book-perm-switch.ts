import { useBookStatus } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookPermSwitchProps } from './BookPermSwitch.types';

const wordsOf = (group: boolean): string[] =>
  group ? [t.bookRoom.perm, t.bookRoom.permAll] : [t.bookRoom.perm];

export function useBookPermSwitch({ perm, name }: BookPermSwitchProps) {
  const status = useBookStatus(perm.store);
  return {
    leads: status.leads,
    on: status.studentPerm,
    set: (on: boolean) => perm.store.setStudentPerm(on),
    label: [...wordsOf(perm.group), name].join('، '),
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
  };
}
