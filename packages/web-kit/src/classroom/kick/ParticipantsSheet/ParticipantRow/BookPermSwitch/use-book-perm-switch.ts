import { useBookStatus } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookPermRow, BookPermSwitchProps } from './BookPermSwitch.types';

/** More than one family seat: who else the switch covers. */
const coversOf = ({ group, meeting }: BookPermRow): string[] =>
  group ? [meeting ? t.bookRoom.permAllMeeting : t.bookRoom.permAll] : [];

export function useBookPermSwitch({ perm, name }: BookPermSwitchProps) {
  const status = useBookStatus(perm.store);
  const covers = coversOf(perm);
  return {
    covers,
    leads: status.leads,
    on: status.studentPerm,
    set: (on: boolean) => perm.store.setStudentPerm(on),
    label: [t.bookRoom.perm, ...covers, name].join('، '),
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
  };
}
