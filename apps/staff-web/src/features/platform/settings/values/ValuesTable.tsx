import { counted } from '@ab/core';
import { Skeleton, t, cn } from '@ab/web-kit';
import { rowKey, type ValueRow } from './lib/value-rows';
import { ValueRowView, type RowEnv } from './rows/ValueRowView';

const v = t.settingsValues;

export interface ValuesTableProps {
  caption: string;
  /** A short line under the caption (the module views: where they are edited). */
  note?: string | undefined;
  rows: readonly ValueRow[];
  env: RowEnv;
  loading: boolean;
}

function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <tr key={i} aria-hidden="true" className="h-[52px] border-b border-rule">
          {Array.from({ length: cols }, (_, j) => (
            <td key={j} className="py-3 pe-4">
              <Skeleton className={j === 0 ? 'w-40' : 'w-20'} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Fixed widths so a row turning dirty never moves columns; phones give the value 45%. */
const SIDE_COL = 'hidden @2xl/values:table-column';
const DESKTOP_COLS = ['', 'w-[30%]', cn('w-[15%]', SIDE_COL), cn('w-[15%]', SIDE_COL), 'w-[12%]'];
const SIDE_HEADS: ReadonlySet<string> = new Set([v.cols.default, v.cols.last]);
const PHONE_COLS = ['', 'w-[45%]'];

/** Table per docs/26b §2; phones keep the first two columns; skeleton rows while loading. */
export function ValuesTable({ caption, note, rows, env, loading }: ValuesTableProps) {
  const cols = env.phone
    ? [v.cols.name, v.cols.value]
    : [v.cols.name, v.cols.value, v.cols.default, v.cols.last, v.cols.action];
  return (
    <div className="@container/values min-w-0 overflow-x-auto">
      <table aria-busy={loading || undefined} className="w-full table-fixed border-collapse text-start">
        <caption className="mb-2 text-start">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold text-ink">{caption}</span>
            {loading ? <span className="text-xs text-ink-3">{v.loading}</span> : <span className="text-xs text-ink-3">{counted(v.count, rows.length)}</span>}
          </span>
          {note && <span className="block text-xs text-ink-3">{note}</span>}
        </caption>
        <colgroup>
          {(env.phone ? PHONE_COLS : DESKTOP_COLS).map((w, i) => (
            <col key={i} className={w || undefined} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-rule-strong">
            {cols.map((c) => (
              <th
                key={c}
                scope="col"
                className={cn(
                  'py-2 pe-4 text-start text-xs font-semibold text-ink-3',
                  SIDE_HEADS.has(c) && 'hidden @2xl/values:table-cell',
                )}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonRows cols={cols.length} />
          ) : (
            rows.map((row) => <ValueRowView key={rowKey(row)} row={row} env={env} />)
          )}
        </tbody>
      </table>
    </div>
  );
}
