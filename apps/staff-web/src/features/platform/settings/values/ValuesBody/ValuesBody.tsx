import { ValueSheet } from '@/features/platform/settings/values/sheet/ValueSheet';
import { ValuesHead } from '@/features/platform/settings/values/ValuesHead';
import { ValuesToolbar } from '@/features/platform/settings/values/ValuesToolbar';
import type { ValuesBodyProps } from './ValuesBody.types';
import { ValuesContent } from './ValuesContent';
import { ValuesNav } from './ValuesNav';
import { useValuesBody } from './use-values-body';

/** Head, search and filters, the group list (side list ≥ shell, chips below) and one table. */
export function ValuesBody(props: ValuesBodyProps) {
  const body = useValuesBody(props);
  return (
    <>
      <ValuesHead
        canWrite={body.api.canWrite}
        counts={body.counts}
        unsaved={body.view.dirty.length}
        onUnsaved={body.showUnsaved}
        onAdd={props.custom.add}
        phone={body.phone}
      />
      <ValuesToolbar
        q={props.search.q ?? ''}
        filter={props.search.filter}
        onQ={body.setQ}
        onFilter={body.setFilter}
        phone={body.phone}
        counts={body.view.filterCounts}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 shell:grid-cols-[220px_minmax(0,1fr)] shell:gap-8">
        <ValuesNav
          chips={body.chips}
          current={body.current}
          counts={body.view.counts}
          allCount={body.allCount}
          onPick={body.pick}
        />
        <ValuesContent
          panels={body.panels}
          caption={body.view.caption}
          note={body.view.note}
          rows={body.view.rows}
          env={body.env}
          busy={body.busy}
          onRetry={props.onRetry}
          onRetryCustom={body.view.retryCustom}
          onClear={body.clear}
        />
      </div>
      {body.sheet && <ValueSheet settingKey={body.sheet} onClose={body.closeSheet} />}
    </>
  );
}
