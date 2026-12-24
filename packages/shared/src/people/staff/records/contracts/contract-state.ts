import { localDateIn } from '@ab/time';
import { lastDayState, type AcademyClock } from '../../papers';
import type { ContractDays, ContractStanding } from './contract-state.types';

const hasStarted = (contract: ContractDays, { now, tz }: AcademyClock): boolean =>
  contract.from_day <= localDateIn(now, tz);

/** How a contract stands today, by the academy's day; `remindDays`: the contract kind's own. */
export function contractState(
  contract: ContractDays,
  remindDays: readonly number[],
  clock: AcademyClock,
): ContractStanding {
  const standing = lastDayState(contract.until_day, remindDays, clock);
  return hasStarted(contract, clock) ? standing : { ...standing, state: 'upcoming' };
}

/** The contract that holds today (no two of a person overlap), or null between two. */
export const currentContract = <C extends ContractDays>(
  contracts: readonly C[],
  clock: AcademyClock,
): C | null =>
  contracts.find(
    (c) => hasStarted(c, clock) && lastDayState(c.until_day, [], clock).state !== 'ended',
  ) ?? null;
