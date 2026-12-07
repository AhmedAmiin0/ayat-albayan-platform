import { currentServerNow } from '@ab/client-core';
import { paidAtFor } from '@/features/finance/payments/api';

/** Empty is omitted so the database keeps the current date or uses now. */
export function broughtAtOf(day: string, now = currentServerNow()): { broughtAt?: string } {
  return day === '' ? {} : { broughtAt: paidAtFor(day, now) };
}
