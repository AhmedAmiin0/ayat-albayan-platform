import { pickByTurn } from '@ab/shared';
import type { ChatRefusal } from '@/modules/messaging/whatsapp';
import { chatContentOf } from './chat-content';
import type { AdvanceStep, NextAction } from './next-action.types';
import type { RunStepDeps, RunStepInput } from './run-step.types';

type Of<K extends NextAction['kind']> = Extract<NextAction, { kind: K }>;

/** A refused send: the window or a stop ends the run; anything else fails it (rule 10). */
const REFUSED: Record<ChatRefusal, Partial<AdvanceStep>> = {
  window_closed: { end_reason: 'window_closed' },
  opted_out: { end_reason: 'stopped' },
  no_number: { failed: true },
  number_not_direct: { failed: true },
  template_not_ready: { failed: true },
};

/** Carries out one nextAction; every write compares the version the claim gave. */
export class RunStep {
  constructor(private readonly deps: RunStepDeps) {}

  async run(input: RunStepInput): Promise<void> {
    const { action } = input;
    if (action.kind === 'send') return this.send(input, action);
    if (action.kind === 'tag') return this.tag(input, action);
    if (action.kind === 'assign') return this.assign(input, action);
    if (action.kind === 'halt') return this.halt(input, action);
    return this.advance(input, this.plainStep(input, action));
  }

  private plainStep(input: RunStepInput, action: Of<'end' | 'defer' | 'advance'>): AdvanceStep {
    if (action.kind === 'advance') return action.step;
    if (action.kind === 'end')
      return { step_key: null, next_step: null, end_reason: action.reason };
    return { step_key: null, next_step: input.run.next_step, due_at: action.until.toISOString() };
  }

  private async advance({ run }: RunStepInput, step: AdvanceStep): Promise<void> {
    await this.deps.repo.advance(run.run_id, run.version, { ...step });
  }

  private async send(input: RunStepInput, action: Of<'send'>): Promise<void> {
    const { run, facts } = input;
    const result = await this.deps.queue.queue({
      contactId: run.contact_id,
      sender: {
        line: 'chat',
        ...(facts.sender_key === null ? {} : { numberId: facts.sender_key }),
      },
      content: chatContentOf(action.message, facts.display_name),
      lane: 'slow',
      origin: { kind: 'automation', id: run.run_id },
      dedupKey: `automation:${run.run_id}:${action.stepKey}`,
      expiresAt: action.expiresAt,
    });
    const step = result.ok
      ? {
          step_key: action.stepKey,
          outcome: 'sent',
          message_id: result.messageId,
          next_step: action.next,
        }
      : {
          step_key: action.stepKey,
          outcome: result.refusal,
          next_step: null,
          ...REFUSED[result.refusal],
        };
    await this.advance(input, step);
  }

  private async tag({ run }: RunStepInput, action: Of<'tag'>): Promise<void> {
    const write = { runId: run.run_id, version: run.version, tagId: action.tagId, op: action.op };
    await this.deps.repo.tag({ ...write, step: { ...action.step } });
  }

  private async assign(input: RunStepInput, action: Of<'assign'>): Promise<void> {
    const by = input.facts.on_by;
    const profileId =
      action.to === 'turn' ? pickByTurn(await this.deps.repo.turns())?.id : action.to;
    if (profileId === undefined || by === null) {
      return this.advance(input, { ...action.step, outcome: 'skipped' });
    }
    const { run } = input;
    const write = { runId: run.run_id, version: run.version, profileId, by };
    await this.deps.repo.assignStep({
      ...write,
      conversationId: action.conversationId,
      step: { ...action.step },
    });
  }

  private async halt({ run }: RunStepInput, action: Of<'halt'>): Promise<void> {
    if (await this.deps.repo.halt(run.automation_id, action.reason))
      await this.deps.bells.stopped(run.automation_id, action.reason);
  }
}
