import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type * as WordHook from '@ab/web-kit/classroom/room/mushaf/stage/PageWord/use-page-word';
import {
  drawn,
  LEAD,
  openStage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

// docs/73 «A mark re-renders only its word», at the UI: each render of a word runs its own hook
// once, so counting the hook's calls per word key counts the word's renders.
const renders = vi.hoisted(() => new Map<string, number>());

vi.mock('@ab/web-kit/classroom/room/mushaf/stage/PageWord/use-page-word', async (load) => {
  const real = await load<typeof WordHook>();
  return {
    usePageWord: (props: Parameters<typeof real.usePageWord>[0]) => {
      renders.set(props.word, (renders.get(props.word) ?? 0) + 1);
      return real.usePageWord(props);
    },
  };
});

// What is counted here is the React Compiler's work, and a coverage run leaves the compiler out
// (packages/config/vite.js).
const isCompilerOff = import.meta.env.MODE === 'coverage';

describe.skipIf(isCompilerOff)('a mark re-renders only its word (the real page word)', () => {
  it('marking, pointing and picking a tool leave the other words alone', async () => {
    const { mushaf } = openStage({ me: LEAD });
    await drawn();
    renders.clear();
    fireEvent.click(word('1:2:2'));
    expect([...renders]).toEqual([['1:2:2', 1]]);
    renders.clear();
    fireEvent.click(screen.getByTestId('mushaf-tool-note'));
    act(() => mushaf.setStudentPerm(true));
    expect(renders.size).toBe(0);
    act(() => mushaf.point('1:1:1'));
    expect([...renders]).toEqual([['1:1:1', 1]]);
  });
});
