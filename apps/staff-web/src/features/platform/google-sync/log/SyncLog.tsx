import { GOOGLE_SYNC_STATES, type GoogleStatusView } from '@ab/catalog';
import { Button, FormAlert, t } from '@ab/web-kit';
import { BlockSkeleton, GoogleBlock, LoadError } from '@/features/platform/google-sync/GoogleBlock';
import { SyncLogRow } from './SyncLogRow';
import { useSyncLog } from './use-sync-log';

const s = t.googleSync.log;

/** The items summary: one count per state, from the status. */
function Counts({ counts }: { counts: GoogleStatusView['counts'] }) {
  return (
    <div className="grid gap-1">
      <p className="text-xs font-semibold text-ink-2">{t.googleSync.counts.title}</p>
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {GOOGLE_SYNC_STATES.map((state) => (
          <div key={state} className="flex items-baseline gap-1.5">
            <dt className="text-ink-2">{s.state[state]}</dt>
            <dd className="font-semibold tabular-nums">{counts[state]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface SyncLogProps {
  status: GoogleStatusView;
  onNote: (message: string) => void;
}

export function SyncLog({ status, onNote }: SyncLogProps) {
  const { list, refresh, reconcile } = useSyncLog(onNote);
  const now = (
    <Button
      size="sm"
      variant="secondary"
      disabled={reconcile.isPending}
      onClick={() => reconcile.mutate()}
    >
      {s.reconcile}
    </Button>
  );
  return (
    <GoogleBlock title={s.title} hint={s.hint} actions={now}>
      <p role="note" className="border-s-2 border-s-rule ps-3 text-xs text-ink-2">
        {t.googleSync.gap}
      </p>
      <Counts counts={status.counts} />
      {reconcile.isError && <FormAlert>{t.googleSync.common.saveError}</FormAlert>}
      {list.isPending && <BlockSkeleton rows={4} />}
      {list.isError && (
        <LoadError message={t.googleSync.loadError} onRetry={() => void list.refetch()} />
      )}
      {list.data?.length === 0 && <p className="text-sm text-ink-3">{s.empty}</p>}
      {list.data && list.data.length > 0 && (
        <ul aria-label={s.title} className="grid divide-y divide-rule border-y border-rule">
          {list.data.map((item) => (
            <SyncLogRow
              key={item.id}
              item={item}
              onRetried={() => onNote(s.retried)}
              onChanged={refresh}
            />
          ))}
        </ul>
      )}
    </GoogleBlock>
  );
}
