import { describe, expect, it } from 'vitest';
import { questionForChild, toChildQuestion } from '..';
import { answerFits, itemKey } from '../..';
import { aQuestion, text } from '../../../testing';

const AT = { seed: 11, no: 1 };
const KINDS = ['choice', 'pairs', 'order', 'verse', 'text'] as const;

describe('toChildQuestion: right answers never leave the server', () => {
  it.each(KINDS)('a %s passes the strict shape of the child', (kind) => {
    const shown = toChildQuestion(aQuestion(kind), AT);
    expect(questionForChild.parse(shown)).toEqual(shown);
  });

  it.each(KINDS)(
    'the shape of the child refuses a stored %s, so none slips out unmixed',
    (kind) => {
      expect(questionForChild.safeParse(aQuestion(kind)).success).toBe(false);
    },
  );

  it('names neither the right choice nor the model answer', () => {
    const choice = aQuestion('choice');
    const { stem } = aQuestion('text');
    expect(toChildQuestion(choice, AT)).toEqual({
      kind: 'choice',
      stem: choice.stem,
      choices: choice.choices,
    });
    expect(toChildQuestion(aQuestion('text'), AT)).toEqual({ kind: 'text', stem });
  });

  it('mixes the items of an order question, never as they were written', () => {
    const { items } = aQuestion('order');
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const shown = toChildQuestion(aQuestion('order'), { seed, no: 1 });
      const mixed = shown.kind === 'order' ? shown.shown : [];
      expect(mixed).not.toEqual(items);
      expect(mixed).toHaveLength(items.length);
      expect(mixed).toEqual(expect.arrayContaining(items));
    }
  });

  it('keeps the left side of pairs and mixes the right side', () => {
    const seen = [1, 2, 3, 4, 5, 6].map((seed) =>
      toChildQuestion(aQuestion('pairs'), { seed, no: 1 }),
    );
    for (const shown of seen) {
      expect(shown).toMatchObject({ left: [text('واحد'), text('اثنان'), text('ثلاثة')] });
    }
    expect(new Set(seen.map((shown) => JSON.stringify(shown))).size).toBeGreaterThan(2);
  });

  it('holds everything an answer needs: the device names what it shows', () => {
    const shown = toChildQuestion(aQuestion('order'), AT);
    const picks = shown.kind === 'order' ? shown.shown.map(itemKey) : [];
    expect(answerFits(aQuestion('order'), { kind: 'order', picks })).toBe(true);
  });

  it('names the hidden words and their options by key, no letter of the ayah', () => {
    const shown = toChildQuestion(aQuestion('verse'), AT);
    expect(shown).toMatchObject({ kind: 'verse', ayah: '1:2', gaps: [{ word: '1:2:4' }] });
    expect(JSON.stringify(shown)).not.toMatch(/[\u0621-\u064A]/);
  });
});
