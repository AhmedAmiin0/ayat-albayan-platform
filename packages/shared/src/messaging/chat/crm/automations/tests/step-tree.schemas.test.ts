import { describe, expect, it } from 'vitest';
import { automationDraftSchema, automationStepsSchema } from '../index';

const wait = (key: string) => ({ kind: 'wait', key, span: { kind: 'minutes', minutes: 5 } });
const end = (key: string) => ({ kind: 'end', key });
const cond = (key: string, yes: unknown[], no: unknown[] = []) => ({
  kind: 'condition',
  key,
  test: { kind: 'answered' },
  yes,
  no,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => wait(`w${i}`));
const ok = (steps: unknown) => automationStepsSchema.safeParse(steps).success;

describe('the step tree (docs/77-crm-automations-plan rule 4)', () => {
  it('takes 20 steps and refuses 21', () => {
    expect(ok(many(20))).toBe(true);
    expect(ok(many(21))).toBe(false);
  });

  it('counts the steps inside a condition', () => {
    expect(ok([cond('c', many(19))])).toBe(true);
    expect(
      ok([
        cond(
          'c',
          many(10),
          many(10).map((s) => ({ ...s, key: `n${s.key}` })),
        ),
      ]),
    ).toBe(false);
  });

  it('takes three levels and refuses a fourth', () => {
    expect(ok([cond('a', [cond('b', [end('e')])])])).toBe(true);
    expect(ok([cond('a', [cond('b', [cond('c', [end('e')])])])])).toBe(false);
  });

  it('refuses an unknown kind, an extra key and a repeated key', () => {
    expect(ok([{ kind: 'loop', key: 'l' }])).toBe(false);
    expect(ok([{ ...end('e'), goto: 'x' }])).toBe(false);
    expect(ok([end('e'), end('e')])).toBe(false);
    expect(ok([cond('e', [end('e')])])).toBe(false);
  });

  it('keeps waits between 5 minutes and 30 days, or an hour of the day', () => {
    const span = (s: unknown) => ok([{ kind: 'wait', key: 'w', span: s }]);
    expect(span({ kind: 'minutes', minutes: 4 })).toBe(false);
    expect(span({ kind: 'minutes', minutes: 43_200 })).toBe(true);
    expect(span({ kind: 'minutes', minutes: 43_201 })).toBe(false);
    expect(span({ kind: 'until_hour', hour: 23 })).toBe(true);
    expect(span({ kind: 'until_hour', hour: 24 })).toBe(false);
  });

  it('sends a template, a text of 1–1000 or a text with 1–3 short buttons', () => {
    const send = (message: unknown) => ok([{ kind: 'send', key: 's', message }]);
    expect(send({ kind: 'text', text: 'السلام عليكم' })).toBe(true);
    expect(send({ kind: 'text', text: 'x'.repeat(1001) })).toBe(false);
    expect(send({ kind: 'buttons', text: 'نعم؟', buttons: ['نعم', 'لا', 'لاحقًا'] })).toBe(true);
    expect(send({ kind: 'buttons', text: 'نعم؟', buttons: ['1', '2', '3', '4'] })).toBe(false);
    expect(send({ kind: 'buttons', text: 'نعم؟', buttons: ['x'.repeat(21)] })).toBe(false);
    const first = { kind: 'first_name', fallback: 'أخي الكريم' };
    expect(send({ kind: 'template', template_key: 'offer', params: { '1': first } })).toBe(true);
  });

  it('refuses a value with a digit of any script (campaigns rule 2)', () => {
    const value = (v: string) =>
      ok([
        {
          kind: 'send',
          key: 's',
          message: {
            kind: 'template',
            template_key: 't',
            params: { '1': { kind: 'text', value: v } },
          },
        },
      ]);
    expect(value('خصم خاص')).toBe(true);
    expect(value('خصم 50')).toBe(false);
    expect(value('خصم ٥٠')).toBe(false);
    expect(value('خصم ۵۰')).toBe(false);
  });

  it('assigns to a person or by turn', () => {
    const to = (t: unknown) => ok([{ kind: 'assign', key: 'a', to: t }]);
    expect(to('turn')).toBe(true);
    expect(to('e1000000-0000-4000-8000-000000000001')).toBe(true);
    expect(to('someone')).toBe(false);
  });
});

describe('the draft', () => {
  const draft = {
    name: 'ترحيب',
    trigger: { kind: 'message', match: { kind: 'has_word', words: ['سعر'] } },
    steps: [end('e')],
    once: true,
    include_families: false,
    sender_key: null,
  };

  it('takes a draft and refuses more than 10 words', () => {
    expect(automationDraftSchema.safeParse(draft).success).toBe(true);
    const words = Array.from({ length: 11 }, (_, i) => `كلمة${'ا'.repeat(i)}`);
    const wide = { ...draft, trigger: { kind: 'message', match: { kind: 'has_word', words } } };
    expect(automationDraftSchema.safeParse(wide).success).toBe(false);
  });

  it('refuses an extra key on the draft', () => {
    expect(automationDraftSchema.safeParse({ ...draft, every: true }).success).toBe(false);
  });
});
