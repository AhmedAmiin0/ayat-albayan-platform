import { Button, HeadActions, Icon, t } from '@ab/web-kit';
import { ExistingDialog } from './ExistingDialog';
import { NewPersonDialog } from './NewPersonDialog';
import type { StaffActionsProps } from './StaffActions.types';
import { useStaffActions } from './use-staff-actions';

export function StaffActions({ onOpen }: StaffActionsProps) {
  const { canWrite, candidates, dialog, open, close } = useStaffActions();
  if (!canWrite) return null;
  return (
    <>
      <HeadActions
        more={
          candidates.length > 0 && (
            <Button variant="secondary" onClick={() => open('existing')}>
              {t.hr.list.addExisting.replace('{n}', String(candidates.length))}
            </Button>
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
