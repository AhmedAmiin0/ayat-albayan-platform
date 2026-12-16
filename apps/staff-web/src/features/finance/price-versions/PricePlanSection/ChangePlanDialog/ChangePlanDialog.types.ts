import type { StudentPricePlan } from '@ab/shared';

export interface ChangePlanDialogProps {
  studentId: string;
  plan: StudentPricePlan;
  onClose: () => void;
  onChanged: (plan: StudentPricePlan) => void;
}

export interface VersionOption {
  value: string;
  label: string;
}
