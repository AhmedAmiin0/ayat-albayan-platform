import {
  branchStart,
  stepAfter,
  stepByKey,
  type AutomationStep,
  type ConditionTest,
  type StepKind,
} from '@ab/shared';
import { addCalendarDays, localDateIn, nextRestStart, restEndsAt, wallInstant } from '@ab/time';
import type { ActionInput, NextAction } from './next-action.types';

/** A test run waits this long at every wait (rule 16). */
const TEST_WAIT_MS = 30_000;
/** At most this many automation messages a person a day over all automations (rule 8). */
const DAY_CAP = 3;

type Of<K extends StepKind> = Extract<AutomationStep, { kind: K }>;
type Plan<K extends StepKind> = (step: Of<K>, input: ActionInput) => NextAction;

const after = (input: ActionInput, key: string) => stepAfter(input.facts.steps, key);
const iso = (at: Date) => at.toISOString();

/** The next instant at `hour`:00 on the person's wall clock, strictly after now. */
function nextHour(now: Date, zone: string, hour: number): Date {
  const hhmm = `${String(hour).padStart(2, '0')}:00`;
  const today = wallInstant(localDateIn(now, zone), hhmm, zone);
  if (today.getTime() > now.getTime()) return today;
  return wallInstant(addCalendarDays(localDateIn(now, zone), 1), hhmm, zone);
}

function waitUntil(step: Of<'wait'>, { run, facts, ctx }: ActionInput): Date {
  if (run.is_test) return new Date(ctx.now.getTime() + TEST_WAIT_MS);
  if (step.span.kind === 'minutes') return new Date(ctx.now.getTime() + step.span.minutes * 60_000);
  return nextHour(ctx.now, facts.zone, step.span.hour);
}

/** The next morning's 08:00: the end of the rest that starts at the next 23:00. */
const nextMorning = (now: Date, zone: string): Date =>
  restEndsAt(nextRestStart(now, zone), zone) ?? nextRestStart(now, zone);

function sendPlan(step: Of<'send'>, input: ActionInput): NextAction {
  const { ctx, facts, run } = input;
  const rest = restEndsAt(ctx.now, facts.zone);
  if (rest !== null) return { kind: 'defer', until: rest };
  const full = !run.is_test && facts.today_sent >= DAY_CAP;
  if (full) return { kind: 'defer', until: nextMorning(ctx.now, facts.zone) };
  const next = after(input, step.key);
  const expiresAt = nextRestStart(ctx.now, facts.zone);
  return { kind: 'send', stepKey: step.key, message: step.message, next, expiresAt };
}

const TESTS: {
  [K in ConditionTest['kind']]: (t: Extract<ConditionTest, { kind: K }>, i: ActionInput) => boolean;
} = {
  has_tag: (t, { facts }) => facts.tag_ids.includes(t.tag_id),
  field_equals: (t, { facts }) => facts.fields[t.field_id] === t.value,
  stage_is: (t, { facts }) => facts.lead_status === t.stage,
  new_client: (_, { facts }) => facts.is_lead && !facts.has_guardian,
  answered: (_, { run, facts }) =>
    facts.last_inbound_at !== null &&
    Date.parse(facts.last_inbound_at) > Date.parse(run.started_at),
};

function conditionPlan(step: Of<'condition'>, input: ActionInput): NextAction {
  const test = TESTS[step.test.kind] as (t: ConditionTest, i: ActionInput) => boolean;
  const outcome = test(step.test, input) ? 'yes' : 'no';
  const next = branchStart(input.facts.steps, step.key, outcome);
  return { kind: 'advance', step: { step_key: step.key, outcome, next_step: next } };
}

function assignPlan(step: Of<'assign'>, input: ActionInput): NextAction {
  const chat = input.facts.conversation_id;
  const next = after(input, step.key);
  if (chat === null)
    return { kind: 'advance', step: { step_key: step.key, outcome: 'skipped', next_step: next } };
  const done = { step_key: step.key, outcome: 'assigned', next_step: next };
  return { kind: 'assign', to: step.to, conversationId: chat, step: done };
}

const PLANS: { [K in StepKind]: Plan<K> } = {
  wait: (step, input) => ({
    kind: 'advance',
    step: {
      step_key: step.key,
      outcome: 'waited',
      next_step: after(input, step.key),
      due_at: iso(waitUntil(step, input)),
    },
  }),
  send: sendPlan,
  condition: conditionPlan,
  tag: (step, input) => ({
    kind: 'tag',
    op: step.op,
    tagId: step.tag_id,
    step: { step_key: step.key, outcome: 'tagged', next_step: after(input, step.key) },
  }),
  assign: assignPlan,
  end: (step) => ({
    kind: 'advance',
    step: { step_key: step.key, outcome: 'ended', next_step: null },
  }),
};

/** The plan of the run's next step; a step that is gone (or none left) finishes the run. */
export function stepPlan(input: ActionInput): NextAction {
  const key = input.run.next_step;
  const step = key === null ? null : stepByKey(input.facts.steps, key);
  if (step === null) return { kind: 'advance', step: { step_key: null, next_step: null } };
  const plan = PLANS[step.kind] as Plan<StepKind>;
  return plan(step, input);
}
