import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { PermSwitchesProps } from './PermSwitches.types';
import { usePermSwitches } from './use-perm-switches';

/** The teacher's switches: the student may point and shade, the students follow her page. */
export function PermSwitches(props: PermSwitchesProps) {
  const p = usePermSwitches(props);
  return (
    <section
      aria-labelledby={p.titleId}
      className="flex flex-col gap-1 rounded-lg border border-rule bg-page p-4"
    >
      <h2 id={p.titleId} className="text-sm font-bold text-ink">
        {t.mushaf.perms.title}
      </h2>
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink">
        <span aria-hidden="true">{t.mushaf.perms.student}</span>
        <Switch
          label={t.mushaf.perms.student}
          testId="mushaf-perm-student"
          words={p.words}
          checked={p.studentPerm}
          onCheckedChange={p.allow}
        />
      </div>
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink">
        <span aria-hidden="true">{t.mushaf.perms.follow}</span>
        <Switch
          label={t.mushaf.perms.follow}
          testId="mushaf-follow"
          words={p.words}
          checked={p.follow}
          onCheckedChange={p.setFollow}
        />
      </div>
    </section>
  );
}
