import { Button, QueryState, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { RunLogProps } from './RunLog.types';
import { RunTable } from './RunTable';
import { useRunLog } from './use-run-log';

/** Who went through it, where they are and why a run ended; names only with inbox.read. */
export function RunLog(props: RunLogProps) {
  const v = useRunLog(props);
  return (
    <div className="grid gap-3">
      <div className="max-w-xs">
        <PickSelect
          label={t.crm.automations.runColumns.state}
          value={v.state}
          options={v.states}
          onPick={v.setState}
        />
      </div>
      <QueryState
        query={v.query}
        rows={6}
        errorText={t.crm.automations.error}
        isEmpty={v.isEmpty}
        empty={<p className="text-sm text-ink-3">{t.crm.automations.emptyRuns}</p>}
      >
        {() => <RunTable rows={v.rows} />}
      </QueryState>
      {v.more && (
        <Button
          variant="secondary"
          onClick={v.loadMore}
          disabled={v.loading}
          className="justify-self-start"
        >
          {t.crm.automations.loadMore}
        </Button>
      )}
    </div>
  );
}
