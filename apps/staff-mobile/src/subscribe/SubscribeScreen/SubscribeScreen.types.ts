import type { FormPrefill } from '@/subscribe/form-prefill';

export type SubscribeParams = FormPrefill & {
  studentId?: string;
  startsOn?: string;
  renew?: string;
};
