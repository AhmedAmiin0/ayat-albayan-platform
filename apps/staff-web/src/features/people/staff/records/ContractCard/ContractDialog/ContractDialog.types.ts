import type { ContractKind, StaffContract } from '@ab/shared';

export interface ContractValues {
  kind: ContractKind;
  from_day: string;
  until_day: string;
  trial_until: string;
  paid_by: string;
  /** As typed: a number of days, or empty. */
  notice_days: string;
  registered_no: string;
  registered_on: string;
}

/** What the form is opened for. */
export interface ContractForm {
  title: string;
  /** The contract that is corrected; null: a new one. */
  contract: StaffContract | null;
  start: ContractValues;
  /** Said above the fields when something stands in the way of saving. */
  note?: string | undefined;
}

export interface ContractDialogProps {
  staffId: string;
  form: ContractForm;
  onClose: () => void;
}
