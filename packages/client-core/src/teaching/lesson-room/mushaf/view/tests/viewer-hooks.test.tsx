// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createMushafStore } from '../../store';
import { fakeMushafFiles } from '../../testing/mushaf-files.fake';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { useMarksSave } from '../use-marks-save';
import { useMushafStageState } from '../use-mushaf-stage-state';
import { useMushafFollow, useMushafShareToggle, useMushafWatch } from '../use-mushaf-viewer';

const GUARDIAN = { identity: 'guardian-1', role: 'guardian' } as const;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('the shared page view hooks', () => {
  it('the leader shares and stops the page', () => {
    const mushaf = createMushafStore(TEACHER);
    const { result } = renderHook(() => useMushafShareToggle(mushaf));
    act(() => result.current.toggle());
    expect(result.current.on).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.on).toBe(false);
  });

  it('the student browses alone and comes back; only a student gets the banner', () => {
    const mushaf = createMushafStore(STUDENT, 3);
    const { result } = renderHook(() => useMushafFollow(mushaf));
    expect(result.current.shown).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.browsing).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.browsing).toBe(false);
    expect(renderHook(() => useMushafFollow(createMushafStore(TEACHER))).result.current.shown).toBe(
      false,
    );
  });

  it('only who neither leads nor learns watches, with the latest mark', () => {
    const mushaf = createMushafStore(GUARDIAN);
    const { result } = renderHook(() => useMushafWatch(mushaf));
    expect(result.current).toEqual({ shown: true, last: null });
    act(() => mushaf.receive({ t: 'mark', w: '1:1:1', k: 'note' }, TEACHER));
    expect(result.current.last).toEqual({ w: '1:1:1', k: 'note' });
    const lead = renderHook(() => useMushafWatch(createMushafStore(TEACHER)));
    expect(lead.result.current.shown).toBe(false);
  });

  it('the stage is ready once the text is read and the font settled', async () => {
    const mushaf = createMushafStore(TEACHER, 2);
    const font = { load: vi.fn(async () => undefined) };
    const room = { mushaf, files: fakeMushafFiles().files, font };
    const { result } = renderHook(() => useMushafStageState(room), { wrapper });
    expect(result.current.ready).toBe(false);
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current).toMatchObject({ page: 2, fontReady: true, failed: false });
    expect(result.current.text?.p).toBe(2);
  });

  it('saves the marks once for the only student and says so', async () => {
    const mushaf = createMushafStore(TEACHER);
    const onSaveMarks = vi.fn(async () => undefined);
    const room = { mushaf, onSaveMarks, students: [{ id: 's-1', name: 'A' }] };
    const { result } = renderHook(() => useMarksSave(room), { wrapper });
    expect(result.current.empty).toBe(true);
    act(() => mushaf.mark('1:1:1', 'mistake'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(onSaveMarks).toHaveBeenCalledWith({
      studentId: 's-1',
      marks: [{ word: '1:1:1', kind: 'mistake', ayah: '1:1' }],
    });
  });
});
