import { Button } from '@ab/web-kit';
import { BulkDialog } from './BulkDialog';
import type { BulkAssignProps } from './BulkAssign.types';
import { useBulkAssign } from './use-bulk-assign';

/** One salesperson for every ticked student, audited by the API (R-ASST-01). */
export function BulkAssign(props: BulkAssignProps) {
  const bulk = useBulkAssign(props);
  if (!bulk.visible) return null;
  return (
    <>
      <Button type="button" variant="secondary" onClick={bulk.show}>
        {bulk.label}
      </Button>
      {bulk.open && <BulkDialog ids={bulk.ids} onClose={bulk.close} onDone={bulk.done} />}
    </>
  );
}
