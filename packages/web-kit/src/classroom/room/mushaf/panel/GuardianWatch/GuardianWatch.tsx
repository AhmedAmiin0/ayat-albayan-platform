import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { GuardianWatchProps } from './GuardianWatch.types';
import { useGuardianWatch } from './use-guardian-watch';

/** Watch only: the latest mark the teacher set, said politely, and where the marks go next. */
export function GuardianWatch(props: GuardianWatchProps) {
  const watch = useGuardianWatch(props);
  if (!watch.shown) return null;
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-rule bg-page p-4">
      <p
        role="status"
        data-testid="mushaf-watch-status"
        className="text-sm font-semibold text-ink empty:hidden"
      >
        {watch.line}
      </p>
      <p className="text-xs text-ink-2">{t.mushaf.watch.note}</p>
    </section>
  );
}
