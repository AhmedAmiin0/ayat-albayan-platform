import { RadioChips, t } from '@ab/web-kit';
import type { SourceCellProps } from './SourceCell.types';
import { useSourceCell } from './use-source-cell';

/**
 * The pipeline row's own setting: the lead statuses or the custom pipelines. Read-only without
 * settings.write; custom disabled, with the reason beside it, while no pipeline is usable.
 */
export function SourceCell(props: SourceCellProps) {
  const v = useSourceCell(props);
  if (!v.shown) return <>{props.extra}</>;
  if (!v.canWrite) return <span className="text-sm text-ink">{v.current}</span>;
  return (
    <div className="grid min-w-0 gap-1.5">
      <RadioChips
        name={v.name}
        legend={t.crm.pipeline.source.label}
        options={v.options}
        value={v.source ?? null}
        onChange={v.pick}
        disabled={v.busy}
      />
      {!v.usable && <p className="text-xs text-ink-2">{t.crm.pipeline.errors.pipeline_missing}</p>}
      {v.error !== null && (
        <p role="alert" className="text-xs text-danger">
          {v.error}
        </p>
      )}
    </div>
  );
}
