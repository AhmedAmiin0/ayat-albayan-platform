import { FOLLOW_UP_STATUSES, type EndReason } from '@ab/shared';
import type { ActionInput } from './next-action.types';

type Check = readonly [(input: ActionInput) => boolean, EndReason | 'actor_gone'];

const answeredSinceStart = ({ run, facts }: ActionInput): boolean =>
  facts.last_inbound_at !== null && Date.parse(facts.last_inbound_at) > Date.parse(run.started_at);

const followUpsWouldWrite = ({ facts, ctx }: ActionInput): boolean =>
  ctx.followUpsOn &&
  facts.is_lead &&
  !facts.has_guardian &&
  FOLLOW_UP_STATUSES.some((status) => status === facts.lead_status);

const liveOnly =
  (test: (input: ActionInput) => boolean) =>
  (input: ActionInput): boolean =>
    !input.run.is_test && test(input);

/** In order, first match wins: the section, the automation, then the person (rule 10). */
const CHECKS: readonly Check[] = [
  [({ ctx }) => !ctx.sectionOn, 'section_off'],
  [liveOnly(({ facts }) => facts.automation_state !== 'on'), 'turned_off'],
  [({ facts }) => !facts.contact_found, 'contact_gone'],
  [({ facts }) => facts.stopped, 'stopped'],
  [({ facts }) => facts.staff_wrote, 'staff_wrote'],
  [answeredSinceStart, 'replied'],
  [({ facts }) => facts.has_guardian && !facts.include_families, 'became_family'],
  [({ facts }) => facts.follow_up_paused, 'paused_by_staff'],
  [followUpsWouldWrite, 'follow_ups_active'],
  [liveOnly(({ facts }) => !facts.on_by_active), 'actor_gone'],
];

/** Why this run must stop now; null = it goes on. Checked at the claim and before the send. */
export const endCheck = (input: ActionInput): EndReason | 'actor_gone' | null =>
  CHECKS.find(([hit]) => hit(input))?.[1] ?? null;
