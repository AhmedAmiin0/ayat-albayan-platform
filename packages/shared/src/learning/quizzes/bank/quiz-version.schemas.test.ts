import { describe, expect, it } from 'vitest';
import { quizVersionBody } from '.';
import { MUSHAF_SET } from '../../../schedule/mushaf';
import { QUIZ_RULES } from '../schemes';
import { aQuiz, aScheme } from '../testing';

const written = {
  way: 'written',
  quiz: aQuiz().ask('choice').build(),
  rules: QUIZ_RULES,
  text_set: MUSHAF_SET,
};
const oral = {
  way: 'oral',
  plan: {
    part: { by: 'words', text: 'الوحدة الثالثة' },
    count: 3,
    place_length: 'half_page',
    scheme: aScheme().build(),
  },
  text_set: MUSHAF_SET,
};
const holds = (body: unknown): boolean => quizVersionBody.safeParse(body).success;

describe('quizVersionBody: all a result was made from, so no later edit touches it', () => {
  it('holds a written quiz with the steps it is marked by', () => {
    expect(quizVersionBody.parse(written)).toEqual(written);
    expect(holds({ ...written, rules: undefined })).toBe(false);
    expect(holds({ ...written, quiz: aQuiz().build() })).toBe(false);
  });

  it('holds an oral exam with its plan and the copy of its scheme', () => {
    expect(quizVersionBody.parse(oral)).toEqual(oral);
    expect(holds({ ...oral, plan: { ...oral.plan, scheme: undefined } })).toBe(false);
  });

  it('names the page files its words were counted in', () => {
    expect(holds({ ...written, text_set: undefined })).toBe(false);
    const sets = ['', '0123456789a', 'x0123456789', '0123456789x', '0123456789'];
    expect(sets.map((set) => holds({ ...oral, text_set: set }))).toEqual([
      ...[false, false, false, false],
      true,
    ]);
  });

  it('is one of the two, never a mix', () => {
    expect(holds({ ...oral, quiz: written.quiz })).toBe(false);
    expect(holds({ ...written, way: 'oral' })).toBe(false);
  });
});

describe('QUIZ_RULES', () => {
  it('asks no pass mark: a quiz has none', () => {
    expect(QUIZ_RULES).toEqual({
      steps: { excellent: 90, very_good: 80, good: 70, acceptable: 60 },
      pass_pct: null,
      fail_word_shown: false,
    });
  });
});
