import { mappedRouteForm } from '@ab/client-core';
import { staffContractRoutes, type StaffContractCreate } from '@ab/shared';
import { useId } from 'react';
import { useAppForm } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { bodyOf, contractIssues, contractPatch } from './contract-dialog.helpers';
import type { ContractDialogProps } from './ContractDialog.types';

/** A new contract is sent whole; of an existing one only what was corrected. */
export function useContractDialog({ staffId, form: opened, onClose }: ContractDialogProps) {
  const add = useHrWrite(staffWrites.addContract);
  const edit = useHrWrite(staffWrites.editContract);
  const { contract, start, title, note } = opened;
  async function save(body: StaffContractCreate) {
    if (contract === null) return add.mutateAsync({ id: staffId, body });
    const patch = contractPatch(body, contract);
    return patch && edit.mutateAsync({ id: staffId, contractId: contract.id, patch });
  }
  const form = useAppForm(
    mappedRouteForm({
      route: staffContractRoutes.add,
      defaultValues: start,
      check: contractIssues,
      codeFields: { contract_overlap: 'from_day' },
      toBody: bodyOf,
      send: async (body) => {
        await save(body);
        onClose();
      },
    }),
  );
  return { form, title, note, kindName: useId() };
}
