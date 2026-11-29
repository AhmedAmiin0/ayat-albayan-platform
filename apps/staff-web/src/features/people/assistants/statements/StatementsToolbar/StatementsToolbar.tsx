import { PAYOUT_STATUSES } from '@ab/catalog';
import { Button, t } from '@ab/web-kit';
import { FilterBar } from '@/features/people/assistants/students/FilterBar';
import type { StatementsToolbarProps } from './StatementsToolbar.types';

const STATUSES = PAYOUT_STATUSES.map((value) => ({ value, label: t.enums.payoutStatus[value] }));

/** The statement filters and, with write access, (re)generating the month's statements. */
export function StatementsToolbar(props: StatementsToolbarProps) {
  const { filter, setFilter, assistants, assistantId, canWrite, pending, hasRows, onGenerate } =
    props;
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <FilterBar
        label={t.assistants.statements.filters}
        value={filter}
        onChange={setFilter}
        statuses={STATUSES}
        assistants={assistantId ? undefined : assistants}
      />
      {canWrite && (
        <Button
          type="button"
          variant="secondary"
          className="mb-4"
          disabled={pending || assistants.length === 0}
          onClick={onGenerate}
        >
          {hasRows ? t.assistants.statements.regenerate : t.assistants.statements.generate}
        </Button>
      )}
    </div>
  );
}
