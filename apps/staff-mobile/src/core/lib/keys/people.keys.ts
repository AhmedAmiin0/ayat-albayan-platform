import { pathKey } from '@ab/mobile-kit';
import type { AssistantPayKeys, EarningsKeys, UserKeys } from './people.keys.types';

const users = pathKey('/users');
const assistantPay = pathKey('/assistant-pay');

// Every user read sits under ['users'], so one invalidation after a write reaches them all.
export const userKeys: UserKeys = {
  all: users,
  roleOptions: [...users, 'role-options'],
  candidates: (kind, q) => [...users, 'candidates', kind, q],
  detail: (id) => [...users, 'detail', id],
};

export const assistantPayKeys: AssistantPayKeys = {
  all: assistantPay,
  assistants: [...assistantPay, 'assistants'],
  commissions: (filter) => [...assistantPay, 'commissions', filter],
  statements: (filter) => [...assistantPay, 'statements', filter],
};

// One teacher's prefix reaches the balance, the sessions and the payments of that teacher.
export const earningsKeys: EarningsKeys = {
  ofTeacher: (teacherId) => [...pathKey('/teacher-earnings'), teacherId],
};
