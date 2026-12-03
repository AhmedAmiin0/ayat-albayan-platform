import { Button, t } from '@ab/web-kit';
import {
  TrialHistoryBody,
  TrialHistoryTitle,
} from '@/features/teaching/booking/trial-date/history/TrialHistoryBody';
import type { HistoryToggleProps } from './HistoryToggle.types';
import { useHistoryToggle } from './use-history-toggle';

/** Collapsed so the wizard comes first. */
export function HistoryToggle({ query }: HistoryToggleProps) {
  const { open, toggle } = useHistoryToggle();
  return (
    <section
      aria-label={t.trialDate.historyTitle}
      className="mb-4 grid gap-2 border-b border-rule pb-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TrialHistoryTitle history={query.data} />
        <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={toggle}>
          {open ? t.trialDate.web.hideHistory : t.trialDate.showHistory}
        </Button>
      </div>
      {open && <TrialHistoryBody query={query} />}
    </section>
  );
}
