// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMushafStore } from '../../store';
import { TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafPen } from '../mushaf-pen';
import { useMushafTool } from '../use-mushaf-tool';

describe('useMushafTool', () => {
  it('follows the picked tool', () => {
    const pen = createMushafPen(createMushafStore(TEACHER));
    const { result } = renderHook(() => useMushafTool(pen));
    expect(result.current).toBe('mistake');
    act(() => pen.pick('erase'));
    expect(result.current).toBe('erase');
  });
});
