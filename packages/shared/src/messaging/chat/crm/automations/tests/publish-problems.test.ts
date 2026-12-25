import { describe, expect, it } from 'vitest';
import type { AutomationDraft, AutomationStep } from '../index';
import { publishProblems } from '../index';

const TAG = 'e1000000-0000-4000-8000-000000000010';
const SENDER = 'e1000000-0000-4000-8000-000000000020';
const FACTS = { templates: ['offer'], readyStarts: ['tag_added', 'message'] } as const;

const minutes = (key: string, m: number): AutomationStep => ({
  kind: 'wait',
  key,
  span: { kind: 'minutes', minutes: m },
});
const text = (key: string): AutomationStep => ({
  kind: 'send',
  key,
  message: { kind: 'text', text: 'أهلًا' },
});
const template = (key: string, name = 'offer'): AutomationStep => ({
  kind: 'send',
  key,
  message: { kind: 'template', template_key: name, params: {} },
});

const draft = (over: Partial<AutomationDraft>): AutomationDraft => ({
  name: 'ترحيب',
  trigger: { kind: 'message', match: { kind: 'any' } },
  steps: [text('s')],
  once: true,
  include_families: false,
  sender_key: SENDER,
  ...over,
});

const kinds = (d: AutomationDraft) => publishProblems(d, FACTS).map((p) => p.problem);

describe('publishProblems (docs/77-crm-automations-plan rule 6)', () => {
  it('passes a text right after a message start', () => {
    expect(publishProblems(draft({}), FACTS)).toEqual([]);
  });

  it('passes a text after waits of exactly 23 hours, refuses one minute more', () => {
    expect(kinds(draft({ steps: [minutes('w', 1380), text('s')] }))).toEqual([]);
    const late = publishProblems(draft({ steps: [minutes('w', 1381), text('s')] }), FACTS);
    expect(late).toEqual([{ problem: 'text_outside_window', step_key: 's', step_kind: 'send' }]);
  });

  it('counts an hour-of-day wait as 24 hours', () => {
    const until: AutomationStep = { kind: 'wait', key: 'w', span: { kind: 'until_hour', hour: 9 } };
    expect(kinds(draft({ steps: [until, text('s')] }))).toEqual(['text_outside_window']);
  });

  it('takes the longest path through an earlier condition', () => {
    const c: AutomationStep = {
      kind: 'condition',
      key: 'c',
      test: { kind: 'answered' },
      yes: [minutes('y', 60)],
      no: [minutes('n', 1380)],
    };
    expect(kinds(draft({ steps: [minutes('w', 5), c, text('s')] }))).toEqual([
      'text_outside_window',
    ]);
  });

  it('refuses any text when the start is not a message', () => {
    const tagged = draft({ trigger: { kind: 'tag_added', tag_id: TAG } });
    expect(kinds(tagged)).toEqual(['text_outside_window']);
    expect(kinds({ ...tagged, steps: [template('s')] })).toEqual([]);
  });

  it('refuses a template not approved on the number', () => {
    expect(publishProblems(draft({ steps: [template('s', 'other')] }), FACTS)).toEqual([
      { problem: 'template_not_ready', step_key: 's', step_kind: 'send' },
    ]);
  });

  it("refuses a tag step that adds the start's own tag, not one that removes it", () => {
    const trigger = { kind: 'tag_added' as const, tag_id: TAG };
    const add: AutomationStep = { kind: 'tag', key: 't', op: 'add', tag_id: TAG };
    expect(kinds(draft({ trigger, steps: [add] }))).toEqual(['adds_own_start']);
    expect(kinds(draft({ trigger, steps: [{ ...add, op: 'remove' }] }))).toEqual([]);
  });

  it('finds a problem inside a condition', () => {
    const c: AutomationStep = {
      kind: 'condition',
      key: 'c',
      test: { kind: 'new_client' },
      yes: [],
      no: [template('deep', 'other')],
    };
    expect(publishProblems(draft({ steps: [c] }), FACTS)[0]?.step_key).toBe('deep');
  });

  it('refuses a start that is not ready yet, no start, no steps and no sender', () => {
    expect(kinds(draft({ trigger: { kind: 'stage_changed', to: 'no_reply' } }))).toContain(
      'not_ready',
    );
    expect(kinds(draft({ trigger: { kind: 'schedule', weekdays: [0], hour: 9 } }))).toContain(
      'not_ready',
    );
    expect(kinds(draft({ trigger: null, steps: [template('s')] }))).toEqual(['no_start']);
    expect(kinds(draft({ steps: [] }))).toEqual(['no_steps']);
    expect(kinds(draft({ sender_key: null }))).toEqual(['no_sender']);
  });

  it('refuses a tree over 20 steps or 3 levels', () => {
    const big = Array.from({ length: 21 }, (_, i) => minutes(`w${i}`, 5));
    expect(kinds(draft({ steps: big }))).toContain('too_big');
  });
});
