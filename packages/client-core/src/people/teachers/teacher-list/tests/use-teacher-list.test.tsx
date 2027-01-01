// @vitest-environment jsdom
import type { TeacherCard } from '@ab/schedule';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TeacherListAnswer } from '../teacher-list.types';
import { useTeacherList } from '../use-teacher-list';

const WORDS = {
  listNote: 'only women',
  nobody: 'no woman free',
  hersNote: 'he stays',
  hersStays: 'her man stays',
  hers: 'hers',
};
const only: TeacherCard = { gender: 'female', girl_list: 'women_only' };
const plain: TeacherCard = { gender: 'female' };
const loading: TeacherListAnswer = {
  data: undefined,
  isPending: true,
  isLeftOut: false,
  words: WORDS,
};
const of = (data: TeacherCard[], over: Partial<TeacherListAnswer> = {}): TeacherListAnswer => ({
  ...loading,
  data,
  isPending: false,
  ...over,
});
const LEFT_OUT = { isLeftOut: true };
const show = (initialProps: TeacherListAnswer) =>
  renderHook((props: TeacherListAnswer) => useTeacherList(props), { initialProps });

describe('useTeacherList: what stands above the teachers of one student (R-OPEN)', () => {
  it('women only: the note in place of the choice of gender', () => {
    expect(show(of([only])).result.current).toEqual({
      showsGender: false,
      note: 'only women',
      nobody: undefined,
    });
  });

  it('men and women, or an older server: the choice of gender and no note', () => {
    const choice = { showsGender: true, note: undefined, nobody: undefined };
    expect(show(of([plain])).result.current).toEqual(choice);
    expect(show(of([{}])).result.current).toEqual(choice);
  });

  it('says neither before the first answer', () => {
    expect(show(loading).result.current).toMatchObject({ showsGender: false, note: undefined });
  });

  it('keeps the last answer while another program loads and over its empty list', () => {
    const { result, rerender } = show(of([only]));
    rerender(loading);
    expect(result.current).toMatchObject({ showsGender: false, note: 'only women' });
    rerender(of([], LEFT_OUT));
    expect(result.current).toEqual({
      showsGender: false,
      note: undefined,
      nobody: 'no woman free',
    });
  });

  it('follows the rule when it changes while the page is open', () => {
    const { result, rerender } = show(of([only]));
    rerender(of([plain]));
    expect(result.current).toMatchObject({ showsGender: true, note: undefined });
  });

  it('a list the rule left empty offers no choice of gender: no wish would fill it', () => {
    expect(show(of([], LEFT_OUT)).result.current).toEqual({
      showsGender: false,
      note: undefined,
      nobody: 'no woman free',
    });
  });

  it('a wish that emptied the list of a girl stays in sight to be taken back', () => {
    const { result } = show(of([], { ...LEFT_OUT, asked: 'female' }));
    expect(result.current).toMatchObject({ showsGender: true, nobody: 'no woman free' });
  });

  it('an empty list of men points to the choice, and one the rule did not empty says nothing', () => {
    expect(show(of([], { ...LEFT_OUT, asked: 'male' })).result.current).toMatchObject({
      showsGender: true,
      nobody: undefined,
    });
    const choice = { showsGender: true, note: undefined, nobody: undefined };
    expect(show(of([])).result.current).toEqual(choice);
  });

  it('an empty list of women says that no woman is there, for whomever it was asked', () => {
    const women = show(of([], { asked: 'female' }));
    expect(women.result.current).toMatchObject({ showsGender: true, nobody: 'no woman free' });
    expect(show(of([{}], { asked: 'female' })).result.current.nobody).toBe(undefined);
  });

  it('a wish for a man stays in sight over a list of women, so it can be taken back', () => {
    expect(show(of([only], { asked: 'male' })).result.current).toMatchObject({
      showsGender: true,
      note: 'only women',
    });
    expect(show(of([only], { asked: 'female' })).result.current.showsGender).toBe(false);
  });

  it('a failed list still lets the person choose', () => {
    expect(show({ ...loading, isPending: false }).result.current.showsGender).toBe(true);
  });
});
