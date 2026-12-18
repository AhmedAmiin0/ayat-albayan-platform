import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { StudentPermProps } from './StudentPerm.types';
import { useStudentPerm } from './use-student-perm';

/** «Highlighting on the page» for every family seat, under the tools; the leader's only. */
export function StudentPerm(props: StudentPermProps) {
  const p = useStudentPerm(props);
  if (!p.leads) return null;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink">
      <span aria-hidden="true">{t.bookRoom.perm}</span>
      <Switch
        label={t.bookRoom.perm}
        testId="book-perm-student"
        words={p.words}
        checked={p.on}
        onCheckedChange={p.allow}
      />
    </div>
  );
}
