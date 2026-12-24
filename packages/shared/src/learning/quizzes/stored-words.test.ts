import { describe, expect, it } from 'vitest';
import {
  attemptState,
  closedBy,
  correctionRefusalCode,
  extraPct,
  finishRefusalCode,
  questionKind,
  resultShow,
  startRefusalCode,
} from '.';

describe('words that stand in the database and in old phones', () => {
  it.each([
    [questionKind, ['choice', 'pairs', 'order', 'verse', 'text']],
    [attemptState, ['open', 'handed_in', 'waiting', 'marked', 'released', 'void']],
    [closedBy, ['person', 'clock']],
    [resultShow, ['word', 'number', 'both']],
    [startRefusalCode, ['taken_off', 'stopped', 'not_open_yet', 'closed', 'no_tries_left']],
    [finishRefusalCode, ['no_place_heard', 'part_missing']],
    [correctionRefusalCode, ['questions_changed']],
  ])('keep their spelling', (words, spelled) => {
    expect(words.options).toEqual(spelled);
  });

  it('extra time is one of four', () => {
    expect([...extraPct.values]).toEqual([0, 25, 50, 100]);
  });
});
