import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { EmptyState, FormAlert, ListSkeleton, t } from '@ab/web-kit';
import type { StatementCan } from './StatementActions';
import { StatementDialogs } from './StatementDialogs';
import { StatementsToolbar } from './StatementsToolbar';
import { errorText } from '@/features/people/assistants/status';
import type { AssistantRow } from '@ab/client-core';
import { useStatementsPanel } from './use-statements-panel';

interface Props {
  assistants: readonly AssistantRow[];
  /** One assistant's own page: no assistant filter. */
  assistantId?: string;
  can: StatementCan;
}

/** R-ASST-03. */
export function StatementsPanel({ assistants, assistantId = '', can }: Props) {
  const { filter, setFilter, list, rows, empty, dialog, setDialog, generate, columns, error } =
    useStatementsPanel(assistants, assistantId, can);

  return (
    <>
      <StatementsToolbar
        filter={filter}
        setFilter={setFilter}
        assistants={assistants}
        assistantId={assistantId}
        canWrite={can.write}
        pending={generate.isPending}
        hasRows={rows.length > 0}
        onGenerate={() => generate.mutate()}
      />
      {error && <FormAlert>{errorText(error)}</FormAlert>}
      {list.isError && <FormAlert>{t.common.error}</FormAlert>}
      {list.isPending && <ListSkeleton />}
      {empty && (
        <TableBox center>
          <EmptyState title={t.assistants.statements.empty} />
        </TableBox>
      )}
      {rows.length > 0 && (
        <DataTable
          fill
          stacked
          clientSort
          clientFilter
          columns={columns}
          data={rows}
          getRowId={(r) => r.id}
        />
      )}
      {dialog && <StatementDialogs open={dialog} onClose={() => setDialog(null)} />}
    </>
  );
}
