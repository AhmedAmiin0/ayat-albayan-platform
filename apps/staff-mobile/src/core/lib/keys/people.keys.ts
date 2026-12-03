import { pathKey } from '@ab/mobile-kit';
import type { AssistantPayKeys, EarningsKeys } from './people.keys.types';

const assistantPay = pathKey('/assistant-pay');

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
