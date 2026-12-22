import { canTransitionLead, type LeadStatus } from '@ab/catalog';
import type { PipelineMoveKind, PipelineMoveReason, PipelineTrialState } from '@ab/shared';
import type { FollowUpStage, MoveAnswer, MoveFacts } from './board-move.types';

// docs/77-crm-pipeline-plan «Moving a card»: only the server runs this, on fresh facts; the apps
// show its answers. LEAD_TRANSITIONS stays the base table. The first rule that matches wins.

interface Move {
  from: LeadStatus;
  to: LeadStatus;
  facts: MoveFacts;
}

const say = (
  kind: PipelineMoveKind,
  reason: PipelineMoveReason | null = null,
  at: string | null = null,
): MoveAnswer => ({ kind, reason, at });
const refused = (reason: PipelineMoveReason, at: string | null = null) =>
  say('refused', reason, at);

const PACKAGE_STAGES: readonly LeadStatus[] = [
  'interested_no_slot',
  'no_reply',
  'trial_booked',
  'converted',
];

const ahead = (f: MoveFacts): boolean => f.trial === 'ahead';
const teacher = (f: MoveFacts): boolean => f.family === 'teacher';

/** A follow-up stage: a trial ahead refuses, a follow-up that would go out asks first. */
function toFollowUp(f: MoveFacts, stage: FollowUpStage): MoveAnswer {
  const due = f.followUpAt[stage];
  if (ahead(f)) return refused('trial_ahead', f.trialAt);
  return due === null ? say('free') : say('confirm', 'follow_up', due);
}

const TO_DONE: Record<PipelineTrialState, (f: MoveFacts) => MoveAnswer> = {
  ahead: (f) => refused('trial_not_yet', f.trialAt),
  attended: () => say('free'),
  awaiting: () => say('free'),
  missed: () => refused('trial_not_held'),
  none: () => say('confirm', 'no_trial_found'),
};

const BOOKED_WHEN_NOT_AHEAD = (f: MoveFacts): MoveAnswer =>
  teacher(f) ? refused('teacher_number') : say('action', 'book_trial');

/** Rule 7, by target. «new» never gets here (rule 3). */
const BY_TARGET: Record<LeadStatus, (f: MoveFacts) => MoveAnswer> = {
  new: () => refused('new_is_automatic'),
  contacted: () => say('free'),
  interested_no_slot: (f) => toFollowUp(f, 'interested_no_slot'),
  no_reply: (f) => toFollowUp(f, 'no_reply'),
  trial_booked: (f) => (ahead(f) ? say('free') : BOOKED_WHEN_NOT_AHEAD(f)),
  trial_done: (f) => TO_DONE[f.trial](f),
  converted: (f) => (teacher(f) ? refused('teacher_number') : say('action', 'subscribe')),
  lost: (f) => (ahead(f) ? refused('trial_ahead', f.trialAt) : say('confirm', 'lost')),
};

type Rule = (m: Move) => MoveAnswer | null;

const RULES: readonly Rule[] = [
  ({ from, to }) => (from === to ? say('current') : null),
  ({ from }) => (from === 'converted' ? refused('converted_fixed') : null),
  ({ to }) => (to === 'new' ? refused('new_is_automatic') : null),
  ({ from, to }) => (from === 'lost' && to !== 'contacted' ? refused('contact_first') : null),
  ({ from, to }) => (canTransitionLead(from, to) ? null : refused('not_from_here')),
  ({ to, facts }) =>
    facts.subscribed && PACKAGE_STAGES.includes(to) ? refused('already_subscribed') : null,
];

/** current, free, confirm, action or refused, with its reason and the time its words name. */
export function boardMove(from: LeadStatus, to: LeadStatus, facts: MoveFacts): MoveAnswer {
  const move = { from, to, facts };
  for (const rule of RULES) {
    const hit = rule(move);
    if (hit) return hit;
  }
  return BY_TARGET[to](facts);
}
