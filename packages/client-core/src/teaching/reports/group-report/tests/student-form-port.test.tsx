// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StudentFormContext, useTellPhase } from '../student-form-port';

const idle = { sent: false, pending: false, failed: false, unsaved: false };

describe('useTellPhase', () => {
  it('tells the row once for each change, and nobody when the form stands alone', () => {
    const tell = vi.fn();
    const around = ({ children }: { children: ReactNode }) => (
      <StudentFormContext value={{ name: 'A', sent: vi.fn(), tell }}>{children}</StudentFormContext>
    );
    const { rerender } = renderHook((form: typeof idle) => useTellPhase('a', form), {
      wrapper: around,
      initialProps: idle,
    });
    rerender({ ...idle });
    rerender({ ...idle, pending: true });
    rerender({ ...idle, failed: true });
    expect(tell.mock.calls).toEqual([
      ['a', null],
      ['a', 'sending'],
      ['a', 'failed'],
    ]);
    expect(() => renderHook(() => useTellPhase('a', idle))).not.toThrow();
  });
});
