import type { StaffKey } from './staff.keys.types';

export interface AssistantPayKeys {
  all: StaffKey;
  assistants: StaffKey;
  commissions: (filter: unknown) => StaffKey;
  statements: (filter: unknown) => StaffKey;
}

export interface EarningsKeys {
  ofTeacher: (teacherId: string) => StaffKey;
}
