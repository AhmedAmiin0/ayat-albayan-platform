// @vitest-environment jsdom
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { courseActionsKey, courseKeys } from '../../../booking';
import { ADDED, FIRST, LESSON, PREVIEW, setup } from './place-harness';

describe('useStudentPlace', () => {
  it('asks nothing and saves nothing before a student is picked', () => {
    const { result, posted } = setup();
    expect(result.current).toMatchObject({ isReady: false, scope: 'one', counted: true });
    act(() => result.current.save());
    expect(posted()).toEqual([]);
  });

  it('sends what the screen showed with the lessons the choice covers', async () => {
    const { result, posted, invalidate, onDone } = setup();
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    act(() => result.current.setScope('remaining'));
    act(() => result.current.setCounted(false));
    expect(result.current.lessons).toBe(4);
    expect(result.current.lines).toMatchObject({
      cover: '4 few, later',
      money: null,
      told: 'told',
    });
    act(() => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(posted()).toHaveLength(1);
    expect(posted()[0]).toMatchObject({
      path: `/lessons/${LESSON}/students`,
      body: {
        ...{ studentId: ADDED.id, scope: 'remaining', counted: false },
        seen: { lessons: 4, studentIds: [FIRST] },
      },
    });
    const stale = [['lessons'], courseKeys.cardLesson(LESSON), courseActionsKey(ADDED.id)];
    for (const queryKey of stale) expect(invalidate).toHaveBeenCalledWith({ queryKey });
  });

  it('a lesson without a running weekly rule offers this lesson only', async () => {
    const { result } = setup({ preview: { ...PREVIEW, remaining: null } });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current).toMatchObject({ canRepeat: false, lessons: 1 });
  });

  it('a retry keeps the request id; another choice is another request', async () => {
    const { result, posted } = setup({ write: async () => Promise.reject(new ApiError(500)) });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    const save = async (times: number) => {
      act(() => result.current.save());
      await waitFor(() => expect(posted()).toHaveLength(times));
      await waitFor(() => expect(result.current.isSaving).toBe(false));
    };
    await save(1);
    expect(result.current.error).toBeInstanceOf(ApiError);
    await save(2);
    act(() => result.current.setCounted(false));
    expect(result.current.error).toBeNull();
    await save(3);
    const ids = posted().map((ask) => (ask.body as { clientRequestId: string }).clientRequestId);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it('holds still while it saves: a second press never reports another choice as done', async () => {
    let answer = (_: object): void => undefined;
    const write = () => new Promise<object>((resolve) => (answer = resolve));
    const { result, posted, onDone } = setup({ write });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.isSaving).toBe(true));
    act(() => result.current.setScope('remaining'));
    act(() => result.current.pick(null));
    act(() => result.current.save());
    expect(result.current).toMatchObject({ scope: 'one', student: ADDED });
    answer({ lessons: 1, family_told: true });
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(posted()).toHaveLength(1);
  });

  it('a failed preview keeps its refusal; a failed refresh keeps the choices', async () => {
    const refused = new ApiError(404, { code: 'lesson_not_found' });
    const { result, answer } = setup({ preview: refused });
    act(() => result.current.pick(ADDED));
    await waitFor(() => expect(result.current.previewError).toBe(refused));
    expect(result.current.isReady).toBe(false);
    answer.preview = PREVIEW;
    act(() => result.current.retryPreview());
    await waitFor(() => expect(result.current.isReady).toBe(true));
    answer.preview = refused;
    act(() => result.current.retryPreview());
    await act(async () => Promise.resolve());
    expect(result.current).toMatchObject({ isReady: true, previewError: null });
    expect(result.current.lines).not.toBeNull();
  });

  it('a student who cannot leave the weekly rule from here: nothing to save', async () => {
    const onRule = { ...ADDED, counted: true, on_lesson: false };
    const preview = { ...PREVIEW, remaining: null, owner: true };
    const { result, posted } = setup({ action: 'remove', students: [onRule], preview });
    act(() => result.current.pick(onRule));
    await waitFor(() => expect(result.current.lines).not.toBeNull());
    expect(result.current.isReady).toBe(false);
    act(() => result.current.save());
    expect(posted()).toHaveLength(0);
  });

  it('who may leave: also a student on the weekly rule alone, from all the remaining ones', async () => {
    const onRule = { ...ADDED, counted: true, on_lesson: false };
    const { result, posted } = setup({
      ...{ action: 'remove', students: [onRule], preview: { ...PREVIEW, remaining: 0 } },
    });
    expect(result.current.leaving.map((s) => s.id)).toEqual([FIRST]);
    await waitFor(() => expect(result.current.leaving).toEqual([onRule]));
    act(() => result.current.pick(onRule));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    act(() => result.current.save());
    await waitFor(() => expect(posted()).toHaveLength(1));
    expect(posted()[0]?.body).toMatchObject({ scope: 'remaining', seen: { lessons: 0 } });
  });
});
