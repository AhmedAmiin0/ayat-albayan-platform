import type { StaffKey } from './staff.keys.types';

export interface UserKeys {
  all: StaffKey;
  roleOptions: StaffKey;
  candidates: (kind: string, q: string) => StaffKey;
  detail: (id: string) => StaffKey;
}

export interface AssistantPayKeys {
  all: StaffKey;
  assistants: StaffKey;
  commissions: (filter: unknown) => StaffKey;
  statements: (filter: unknown) => StaffKey;
}

export interface EarningsKeys {
  ofTeacher: (teacherId: string) => StaffKey;
}
