import type { PaymentMethod } from '@ab/catalog';

export interface PayStatementFieldsProps {
  method: PaymentMethod;
  setMethod: (method: PaymentMethod) => void;
  day: string;
  setDay: (day: string) => void;
  note: string;
  setNote: (note: string) => void;
}
