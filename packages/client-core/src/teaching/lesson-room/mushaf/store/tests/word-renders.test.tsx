// @vitest-environment jsdom
import type { WordKey } from '@ab/shared';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';
import { useMushafWord } from '../use-mushaf-word';

const WORDS: WordKey[] = Array.from(
  { length: 40 },
  (_, i) => `2:${Math.floor(i / 8) + 1}:${(i % 8) + 1}`,
);

function setup() {
  const mushaf = createMushafStore(TEACHER);
  const renders = new Map<WordKey, number>();
  const Word = ({ word }: { word: WordKey }) => {
    const view = useMushafWord(mushaf, word);
    renders.set(word, (renders.get(word) ?? 0) + 1);
    return createElement('span', {
      'data-testid': word,
      'data-mark': view.mark ?? undefined,
      'data-shaded': String(view.shaded),
      'data-pointed': view.pointer ?? undefined,
    });
  };
  const Page = () =>
    createElement('p', null, ...WORDS.map((w) => createElement(Word, { key: w, word: w })));
  render(createElement(Page));
  renders.clear();
  return { mushaf, renders };
}

afterEach(cleanup);

describe('a mark re-renders only its word', () => {
  it('re-renders the marked word alone', () => {
    const { mushaf, renders } = setup();
    act(() => mushaf.mark('2:3:4', 'mistake'));
    expect([...renders]).toEqual([['2:3:4', 1]]);
    expect(screen.getByTestId('2:3:4').dataset.mark).toBe('mistake');
  });

  it('a pointer move re-renders the old and the new word only', () => {
    const { mushaf, renders } = setup();
    act(() => mushaf.point('2:1:1'));
    renders.clear();
    act(() => mushaf.point('2:1:2'));
    expect(new Map(renders)).toEqual(
      new Map([
        ['2:1:1', 1],
        ['2:1:2', 1],
      ]),
    );
    expect(screen.getByTestId('2:1:2').dataset.pointed).toBe('me');
  });

  it('shading an ayah re-renders its words only', () => {
    const { mushaf, renders } = setup();
    act(() => mushaf.shade('2:2', true));
    expect([...renders.keys()].toSorted()).toEqual(
      WORDS.filter((w) => w.startsWith('2:2:')).toSorted(),
    );
  });

  it('a page turn or a switch re-renders no word', () => {
    const { mushaf, renders } = setup();
    act(() => {
      mushaf.goto(3);
      mushaf.setStudentPerm(true);
      mushaf.setFollow(true);
    });
    expect(renders.size).toBe(0);
  });
});
