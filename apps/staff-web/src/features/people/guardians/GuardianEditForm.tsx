import { useQuery } from '@tanstack/react-query';
import { Dialog, FormAlert, t } from '@ab/web-kit';
import { guardianDetailQuery } from './api';
import { GuardianForm } from './GuardianForm';
import { GuardianPhones } from './GuardianPhones';

export interface GuardianEditDialogProps {
  guardianId: string;
  onClose: () => void;
  onDone: (notice: string) => void;
}

/** Admin only, saved with PATCH /guardians/:id. */
export function GuardianEditDialog({ guardianId, onClose, onDone }: GuardianEditDialogProps) {
  const guardian = useQuery(guardianDetailQuery(guardianId));
  return (
    <Dialog title={t.guardians.edit} onClose={onClose} className="max-w-[640px]">
      {guardian.isError && <FormAlert>{t.common.error}</FormAlert>}
      {guardian.isPending && <p className="text-ink-3">{t.common.loading}</p>}
      {guardian.data && <GuardianPhones guardian={guardian.data} onDone={onDone} />}
      {guardian.data && <GuardianForm guardian={guardian.data} onClose={onClose} onDone={onDone} />}
    </Dialog>
  );
}
