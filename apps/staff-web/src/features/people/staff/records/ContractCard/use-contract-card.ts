import { useRef, useState } from 'react';
import type { StaffContract } from '@ab/shared';
import { t, usePermissions } from '@ab/web-kit';
import { useLostFocus } from '@/features/people/staff/focus';
import { contractPlan, editForm } from './contract-forms';
import type { ContractForm } from './ContractDialog';
import type { ContractCardProps } from './ContractCard.types';

const C = t.hr.file.contract;

const placeOf = (contract: StaffContract, at: number) => ({
  contract,
  place: at === 0 ? ('now' as const) : ('next' as const),
});

export function useContractCard({ contracts }: ContractCardProps) {
  const [form, setForm] = useState<ContractForm | null>(null);
  const [readsPast, setReadsPast] = useState(false);
  const { can } = usePermissions();
  const card = useRef<HTMLElement>(null);
  useLostFocus(card, form !== null);
  const { past, current, next } = contractPlan(contracts);
  const writes = can('staff.write');
  /** The list of those that are over gives way to the form. */
  const edit = (contract: StaffContract) => {
    setReadsPast(false);
    setForm(editForm(contract));
  };
  return {
    card,
    blocks: current.map(placeOf),
    past,
    emptyText: past.length === 0 ? C.none : C.noneNow,
    pastLabel: C.past.replace('{n}', String(past.length)),
    form,
    onEdit: writes ? edit : null,
    onNext: writes ? () => setForm(next) : null,
    nextLabel: next.title,
    closeForm: () => setForm(null),
    readsPast,
    openPast: () => setReadsPast(true),
    closePast: () => setReadsPast(false),
  };
}
