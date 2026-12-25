import type { AutomationStep, ConditionTest } from '@ab/shared';
import type { RunFacts } from '@/modules/messaging/numbers/crm/automations/store';
import { describe, expect, it } from 'vitest';
import { nextAction } from '@/modules/messaging/numbers/crm/automations/job/next-action';
import { aClaimedRun, NOW } from './claimed-run.builder';

const TAG = 'b7000000-0000-4000-8000-000000000010';
const PERSON = 'b7000000-0000-4000-8000-000000000011';
const hello = { kind: 'text' as const, text: 'أهلًا' };
const text: AutomationStep = { kind: 'send', key: 's1', message: hello };
const wait = (minutes: number): AutomationStep => ({
  kind: 'wait',
  key: 'w',
  span: { kind: 'minutes', minutes },
});
const end: AutomationStep = { kind: 'end', key: 'e' };
const plus = (ms: number) => new Date(NOW.getTime() + ms).toISOString();

interface Case {
  test: ConditionTest;
  facts: Partial<RunFacts>;
  branch: 'yes' | 'no';
}

describe('nextAction plans the next step (rules 4, 8, 9)', () => {
  it('a wait moves on after its minutes; a test waits 30 seconds', () => {
    const b = aClaimedRun().steps([wait(60), end]);
    const step = { step_key: 'w', outcome: 'waited', next_step: 'e', due_at: plus(3_600_000) };
    expect(nextAction(b.build())).toEqual({ kind: 'advance', step });
    const t = nextAction(b.run({ is_test: true }).build());
    expect(t).toEqual({ kind: 'advance', step: { ...step, due_at: plus(30_000) } });
  });

  it('a wait until an hour lands on that hour in the person’s zone, within a day', () => {
    const until: AutomationStep = {
      kind: 'wait',
      key: 'w',
      span: { kind: 'until_hour', hour: 10 },
    };
    const act = nextAction(aClaimedRun().steps([until]).build());
    expect(act).toMatchObject({ step: { due_at: '2027-01-05T07:00:00.000Z', next_step: null } });
    const later = { ...until, span: { kind: 'until_hour' as const, hour: 13 } };
    expect(nextAction(aClaimedRun().steps([later]).build())).toMatchObject({
      step: { due_at: '2027-01-04T10:00:00.000Z' },
    });
  });

  it('sends with the next step and the person’s next 23:00 as its expiry', () => {
    expect(nextAction(aClaimedRun().steps([text, end]).build())).toEqual({
      kind: 'send',
      stepKey: 's1',
      message: hello,
      next: 'e',
      expiresAt: new Date('2027-01-04T20:00:00.000Z'),
    });
  });

  it('a send in rest hours waits for 08:00 in the person’s zone', () => {
    const night = aClaimedRun().steps([text]).at(new Date('2027-01-04T21:30:00.000Z'));
    expect(nextAction(night.build())).toEqual({
      kind: 'defer',
      until: new Date('2027-01-05T05:00:00.000Z'),
    });
  });

  it('a fourth automation message in a day waits for the next morning; a test does not', () => {
    const full = aClaimedRun().steps([text]).facts({ today_sent: 3 });
    expect(nextAction(full.build())).toEqual({
      kind: 'defer',
      until: new Date('2027-01-05T05:00:00.000Z'),
    });
    expect(nextAction(full.facts({ today_sent: 2 }).build()).kind).toBe('send');
    expect(nextAction(full.run({ is_test: true }).build()).kind).toBe('send');
  });

  it.each([
    { test: { kind: 'has_tag', tag_id: TAG }, facts: { tag_ids: [TAG] }, branch: 'yes' },
    { test: { kind: 'has_tag', tag_id: TAG }, facts: {}, branch: 'no' },
    {
      test: { kind: 'field_equals', field_id: TAG, value: 'جدة' },
      facts: { fields: { [TAG]: 'جدة' } },
      branch: 'yes',
    },
    { test: { kind: 'stage_is', stage: 'new' }, facts: {}, branch: 'yes' },
    {
      test: { kind: 'new_client' },
      facts: { has_guardian: true, include_families: true },
      branch: 'no',
    },
    { test: { kind: 'answered' }, facts: {}, branch: 'no' },
  ] satisfies Case[])('a condition $test.kind takes $branch', ({ test, facts, branch }) => {
    const c: AutomationStep = {
      kind: 'condition',
      key: 'c',
      test,
      yes: [{ kind: 'end', key: 'y' }],
      no: [end],
    };
    const act = nextAction(aClaimedRun().steps([c]).facts(facts).build());
    expect(act).toEqual({
      kind: 'advance',
      step: { step_key: 'c', outcome: branch, next_step: branch === 'yes' ? 'y' : 'e' },
    });
  });

  it('tags and assigns through their own writes; an assign without a chat is skipped', () => {
    const tag: AutomationStep = { kind: 'tag', key: 't', op: 'add', tag_id: TAG };
    expect(nextAction(aClaimedRun().steps([tag, end]).build())).toEqual({
      kind: 'tag',
      op: 'add',
      tagId: TAG,
      step: { step_key: 't', outcome: 'tagged', next_step: 'e' },
    });
    const assign: AutomationStep = { kind: 'assign', key: 'a', to: PERSON };
    expect(nextAction(aClaimedRun().steps([assign]).build())).toMatchObject({
      kind: 'assign',
      to: PERSON,
    });
    const lonely = aClaimedRun().steps([assign]).facts({ conversation_id: null });
    expect(nextAction(lonely.build())).toEqual({
      kind: 'advance',
      step: { step_key: 'a', outcome: 'skipped', next_step: null },
    });
  });

  it('an end step or a step that is gone finishes the run', () => {
    expect(nextAction(aClaimedRun().steps([end]).build())).toEqual({
      kind: 'advance',
      step: { step_key: 'e', outcome: 'ended', next_step: null },
    });
    const gone = aClaimedRun().steps([end], 'removed');
    expect(nextAction(gone.build())).toEqual({
      kind: 'advance',
      step: { step_key: null, next_step: null },
    });
  });
});
