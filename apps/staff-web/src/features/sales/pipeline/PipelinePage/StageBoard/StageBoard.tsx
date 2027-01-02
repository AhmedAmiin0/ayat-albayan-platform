import { t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import type { StageBoardProps } from './StageBoard.types';
import { StageColumn } from './StageColumn';

/**
 * The board: the page's one fill box (docs/66 §1.2). On a tall window one box scrolls both ways
 * with the stage headings pinned inside it and the columns of one height; on a short window it
 * flows with the page and scrolls only sideways. The row never shrinks to the box (`shrink-0`):
 * a column cut at the box edge would carry its pinned heading away with it. Leads and deals
 * share it; `kind` draws a card.
 */
export function StageBoard<C>({ columns, kind, onDrop, onShowAll, onAdd }: StageBoardProps<C>) {
  return (
    <TableBox className="overflow-x-auto">
      <div
        role="group"
        aria-label={t.crm.pipeline.title}
        className="flex min-h-full shrink-0 gap-3 p-3"
      >
        {columns.map((column) => (
          <StageColumn
            key={column.key}
            column={column}
            kind={kind}
            onDrop={onDrop}
            onShowAll={onShowAll}
            onAdd={onAdd}
          />
        ))}
      </div>
    </TableBox>
  );
}
