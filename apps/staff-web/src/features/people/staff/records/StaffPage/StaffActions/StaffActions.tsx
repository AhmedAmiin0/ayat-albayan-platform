import { Button, HeadActions, Icon, t } from '@ab/web-kit';
import { ExistingDialog } from './ExistingDialog';
import { MoreActions } from './MoreActions';
import { NewPersonDialog } from './NewPersonDialog';
import type { StaffActionsProps } from './StaffActions.types';
import { useStaffActions } from './use-staff-actions';

export function StaffActions({ onOpen }: StaffActionsProps) {
  const { canWrite, candidates, hasDepartments, dialog, open, close } = useStaffActions();
  if (!canWrite) return null;
  return (
    <>
      <HeadActions
        more={
          (hasDepartments || candidates.length > 0) && (
            <MoreActions
              hasDepartments={hasDepartments}
              waiting={candidates.length}
              onExisting={() => open('existing')}
            />
          )
        }
        primary={
          <Button onClick={() => open('person')}>
            <Icon name="plus" />
            {t.hr.list.add}
          </Button>
        }
      />
      {dialog === 'person' && (
        <NewPersonDialog candidates={candidates} onClose={close} onOpen={onOpen} />
      )}
      {dialog === 'existing' && <ExistingDialog candidates={candidates} onClose={close} />}
    </>
  );
}
