import type { StaffKey } from './staff.keys.types';

export interface RootKeys {
  all: StaffKey;
}

export interface NotifRuleKeys {
  all: StaffKey;
  catalogue: (version: number) => StaffKey;
}

export interface PaymentKeys {
  all: StaffKey;
  lists: StaffKey;
}

export interface MoneyKeys {
  moved: readonly StaffKey[];
}

export interface ExpenseKeys {
  added: readonly StaffKey[];
}
