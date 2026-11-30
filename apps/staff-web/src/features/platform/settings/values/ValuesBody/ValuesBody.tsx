import { ValueSheet } from '@/features/platform/settings/values/sheet/ValueSheet';
import { ValuesHead } from '@/features/platform/settings/values/ValuesHead';
import { ValuesToolbar } from '@/features/platform/settings/values/ValuesToolbar';
import type { ValuesBodyProps } from './ValuesBody.types';
import { ValuesContent } from './ValuesContent';
import { ValuesNav } from './ValuesNav';
import { useValuesBody } from './use-values-body';

/** Head, search and filters, the group list (side list ≥ shell, chips below) and one table. */
export function ValuesBody(props: ValuesBodyProps) {
  const { search, custom } = props;
  const body = useValuesBody(props);
  const { view, phone } = body;
  return (
    <>
      <ValuesHead
        canWrite={body.api.canWrite}
        counts={body.counts}
        unsaved={view.dirty.length}
        onUnsaved={body.showUnsaved}
        onAdd={custom.add}
        phone={phone}
      />
      <ValuesToolbar
        q={search.q ?? ''}
        filter={search.filter}
        onQ={body.setQ}
        onFilter={body.setFilter}
        phone={phone}
        counts={view.filterCounts}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 shell:grid-cols-[220px_minmax(0,1fr)] shell:gap-8">
        <ValuesNav
          chips={body.chips}
          current={body.current}
          counts={view.counts}
          allCount={body.allCount}
          onPick={body.pick}
        />
        <ValuesContent
          panels={body.panels}
          caption={view.caption}
          note={view.note}
          rows={view.rows}
          env={body.env}
          busy={body.busy}
          onRetry={props.onRetry}
          onRetryCustom={view.retryCustom}
          onClear={body.clear}
        />
      </div>
      {body.sheet && <ValueSheet settingKey={body.sheet} onClose={body.closeSheet} />}
    </>
  );
}
