import { describe, expect, it } from 'vitest';
import { aClaimedRun, NOW, RUN_ID } from './claimed-run.builder';
import { MESSAGE, runStepSetup } from './run-step.fakes';

const { run, facts } = aClaimedRun().build();
const hello = { kind: 'text' as const, text: 'أهلًا' };
const send = { kind: 'send' as const, stepKey: 's1', message: hello, next: 'e', expiresAt: NOW };

describe('RunStep: one decision carried out', () => {
  it('queues a send in the slow lane, owned by the run, keyed per step; then notes the step', async () => {
    const t = runStepSetup();
    await t.runner.run({ run, facts, action: send });
    expect(t.queue.queue).toHaveBeenCalledWith({
      contactId: run.contact_id,
      sender: { line: 'chat', numberId: facts.sender_key },
      content: { kind: 'text', body: 'أهلًا' },
      lane: 'slow',
      origin: { kind: 'automation', id: RUN_ID },
      dedupKey: `automation:${RUN_ID}:s1`,
      expiresAt: NOW,
    });
    expect(t.repo.advance).toHaveBeenCalledWith(RUN_ID, run.version, {
      step_key: 's1',
      outcome: 'sent',
      message_id: MESSAGE,
      next_step: 'e',
    });
  });

  it('after a crash between the send and the note, the replay notes it and sends nothing new', async () => {
    const t = runStepSetup({ queued: { ok: true, messageId: MESSAGE, already: true } });
    await t.runner.run({ run, facts, action: send });
    expect(t.queue.queue).toHaveBeenCalledTimes(1);
    expect(t.repo.advance).toHaveBeenCalledWith(
      RUN_ID,
      run.version,
      expect.objectContaining({ message_id: MESSAGE }),
    );
  });

  it.each([
    { refusal: 'window_closed' as const, step: { end_reason: 'window_closed' } },
    { refusal: 'opted_out' as const, step: { end_reason: 'stopped' } },
    { refusal: 'template_not_ready' as const, step: { failed: true } },
    { refusal: 'no_number' as const, step: { failed: true } },
  ])('a refused send ($refusal) ends or fails the run', async ({ refusal, step }) => {
    const t = runStepSetup({ queued: { ok: false, refusal } });
    await t.runner.run({ run, facts, action: send });
    expect(t.repo.advance).toHaveBeenCalledWith(RUN_ID, run.version, {
      step_key: 's1',
      outcome: refusal,
      next_step: null,
      ...step,
    });
  });

  it('an end, a defer and a plain advance write the run only', async () => {
    const t = runStepSetup();
    await t.runner.run({ run, facts, action: { kind: 'end', reason: 'replied' } });
    await t.runner.run({ run, facts, action: { kind: 'defer', until: NOW } });
    expect(t.repo.advance.mock.calls.map((c) => c[2])).toEqual([
      { step_key: null, next_step: null, end_reason: 'replied' },
      { step_key: null, next_step: run.next_step, due_at: NOW.toISOString() },
    ]);
    expect(t.queue.queue).not.toHaveBeenCalled();
  });

  it('a stop for a gone actor rings the admins only for the pass that stopped it', async () => {
    const first = runStepSetup({ halted: true });
    await first.runner.run({ run, facts, action: { kind: 'halt', reason: 'actor_gone' } });
    expect(first.bells.stopped).toHaveBeenCalledWith(run.automation_id, 'actor_gone');
    const second = runStepSetup({ halted: false });
    await second.runner.run({ run, facts, action: { kind: 'halt', reason: 'actor_gone' } });
    expect(second.bells.stopped).not.toHaveBeenCalled();
  });

  it('assigns by turn to the available person waiting longest, by the one who switched it on', async () => {
    const turns = [
      {
        id: 'b7200000-0000-4000-8000-000000000002',
        available: true,
        lastAssignedAt: '2027-01-03T00:00:00.000Z',
      },
      {
        id: 'b7200000-0000-4000-8000-000000000001',
        available: true,
        lastAssignedAt: '2027-01-01T00:00:00.000Z',
      },
      { id: 'b7200000-0000-4000-8000-000000000003', available: false, lastAssignedAt: null },
    ];
    const t = runStepSetup({ turns });
    const step = { step_key: 'a', outcome: 'assigned', next_step: null };
    const chat = facts.conversation_id ?? '';
    await t.runner.run({
      run,
      facts,
      action: { kind: 'assign', to: 'turn', conversationId: chat, step },
    });
    expect(t.repo.assignStep).toHaveBeenCalledWith({
      runId: RUN_ID,
      version: run.version,
      conversationId: chat,
      profileId: turns[1]?.id,
      by: facts.on_by,
      step,
    });
    expect(t.repo.advance).not.toHaveBeenCalled();
  });

  it('skips an assignment with nobody available', async () => {
    const t = runStepSetup({ turns: [] });
    const step = { step_key: 'a', outcome: 'assigned', next_step: null };
    await t.runner.run({
      run,
      facts,
      action: { kind: 'assign', to: 'turn', conversationId: 'c', step },
    });
    expect(t.repo.assignStep).not.toHaveBeenCalled();
    expect(t.repo.advance).toHaveBeenCalledWith(RUN_ID, run.version, {
      ...step,
      outcome: 'skipped',
    });
  });

  it('tags through one write that also notes the step', async () => {
    const t = runStepSetup();
    const step = { step_key: 't', outcome: 'tagged', next_step: null };
    await t.runner.run({ run, facts, action: { kind: 'tag', op: 'add', tagId: 'x', step } });
    expect(t.repo.tag).toHaveBeenCalledWith({
      runId: RUN_ID,
      version: run.version,
      tagId: 'x',
      op: 'add',
      step,
    });
    expect(t.repo.advance).not.toHaveBeenCalled();
  });
});
