import type { AutomationDraft, AutomationTrigger } from './automation-draft.schemas';
import type { AutomationStep } from './automation-steps.schemas';
import { MAX_LEVELS, MAX_STEPS, type PublishProblemKind } from './automation-words.schemas';
import type { PublishFacts, PublishProblem } from './publish-problems.types';
import { treeProblem } from './step-tree';

/** WhatsApp's window is 24 hours; a text must land with an hour to spare. */
const TEXT_LIMIT_MIN = 23 * 60;
/** An hour-of-day wait can last up to a whole day. */
const UNTIL_HOUR_MIN = 24 * 60;

interface Ctx {
  trigger: AutomationTrigger | null;
  facts: PublishFacts;
}

const waitOf = (step: AutomationStep): number => {
  if (step.kind !== 'wait') return 0;
  return step.span.kind === 'minutes' ? step.span.minutes : UNTIL_HOUR_MIN;
};

/** The longest wait through a list, conditions taking their longer branch. */
const longestWait = (list: readonly AutomationStep[]): number =>
  list.reduce((sum, step) => sum + waitOf(step) + branchWait(step), 0);

const branchWait = (step: AutomationStep): number =>
  step.kind === 'condition' ? Math.max(longestWait(step.yes), longestWait(step.no)) : 0;

const isFreeText = (step: AutomationStep): boolean =>
  step.kind === 'send' && step.message.kind !== 'template';

const textLate = (ctx: Ctx, waited: number): boolean =>
  ctx.trigger?.kind !== 'message' || waited > TEXT_LIMIT_MIN;

const templateMissing = (ctx: Ctx, step: AutomationStep): boolean =>
  step.kind === 'send' &&
  step.message.kind === 'template' &&
  !ctx.facts.templates.includes(step.message.template_key);

const addsOwnStart = (ctx: Ctx, step: AutomationStep): boolean =>
  step.kind === 'tag' &&
  step.op === 'add' &&
  ctx.trigger?.kind === 'tag_added' &&
  ctx.trigger.tag_id === step.tag_id;

function stepProblems(ctx: Ctx, step: AutomationStep, waited: number): PublishProblemKind[] {
  const checks: [boolean, PublishProblemKind][] = [
    [isFreeText(step) && textLate(ctx, waited), 'text_outside_window'],
    [templateMissing(ctx, step), 'template_not_ready'],
    [addsOwnStart(ctx, step), 'adds_own_start'],
  ];
  return checks.filter(([hit]) => hit).map(([, kind]) => kind);
}

function listProblems(ctx: Ctx, list: readonly AutomationStep[], before: number): PublishProblem[] {
  let waited = before;
  return list.flatMap((step) => {
    const own = stepProblems(ctx, step, waited).map((problem) => ({
      problem,
      step_key: step.key,
      step_kind: step.kind,
    }));
    const inner =
      step.kind === 'condition'
        ? [...listProblems(ctx, step.yes, waited), ...listProblems(ctx, step.no, waited)]
        : [];
    waited += waitOf(step) + branchWait(step);
    return [...own, ...inner];
  });
}

const whole = (problem: PublishProblemKind): PublishProblem => ({
  problem,
  step_key: null,
  step_kind: null,
});

function draftProblems(draft: AutomationDraft, facts: PublishFacts): PublishProblemKind[] {
  const tree = treeProblem(draft.steps, { steps: MAX_STEPS, levels: MAX_LEVELS });
  const checks: [boolean, PublishProblemKind][] = [
    [draft.trigger === null, 'no_start'],
    [draft.trigger !== null && !facts.readyStarts.includes(draft.trigger.kind), 'not_ready'],
    [draft.steps.length === 0, 'no_steps'],
    [draft.sender_key === null, 'no_sender'],
    [tree !== null, 'too_big'],
  ];
  return checks.filter(([hit]) => hit).map(([, kind]) => kind);
}

/** Every reason a draft cannot be published (rule 6); empty = it can. One copy, used by the api. */
export function publishProblems(draft: AutomationDraft, facts: PublishFacts): PublishProblem[] {
  const ctx = { trigger: draft.trigger, facts };
  return [...draftProblems(draft, facts).map(whole), ...listProblems(ctx, draft.steps, 0)];
}
