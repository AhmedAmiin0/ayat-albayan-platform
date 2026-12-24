import { lastDayState, type AcademyClock } from '../last-day';
import type {
  EndingContract,
  HeldPaper,
  PaperStanding,
  PaperStandingInput,
} from './paper-state.types';

/** Only an accepted paper completes a kind, ends or is reminded of (docs/81 §6). */
export const isAccepted = (paper: Pick<HeldPaper, 'accepted_at'>): boolean =>
  paper.accepted_at !== null;

export const paperLastDay = (
  paper: HeldPaper,
  contracts: readonly EndingContract[],
): string | null =>
  paper.contract_id === null
    ? paper.valid_until
    : (contracts.find((contract) => contract.id === paper.contract_id)?.until_day ?? null);

export function paperStanding(
  { paper, contracts, remindDays }: PaperStandingInput,
  clock: AcademyClock,
): PaperStanding {
  const valid_until = paperLastDay(paper, contracts);
  return isAccepted(paper)
    ? { valid_until, ...lastDayState(valid_until, remindDays, clock) }
    : { valid_until, state: 'waiting', days_left: null };
}
