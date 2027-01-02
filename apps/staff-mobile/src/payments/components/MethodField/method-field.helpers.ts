import { PAYMENT_METHODS, type PaymentMethod } from '@ab/catalog';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { MethodChoice } from './MethodField.types';

export const methodPills = (): FilterPill<MethodChoice>[] =>
  PAYMENT_METHODS.map((value) => ({ value, label: t.enums.paymentMethod[value] }));

/** Only a real method is told: '' stands for none, and no pill has it. */
export const pickedMethod =
  (onChange: (method: PaymentMethod) => void) =>
  (choice: MethodChoice): void => {
    if (choice) onChange(choice);
  };
