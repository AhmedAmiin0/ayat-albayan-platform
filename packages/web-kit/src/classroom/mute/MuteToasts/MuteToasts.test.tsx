import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MuteToast } from '@ab/web-kit/classroom/mute/use-mute';
import { MuteToasts } from './MuteToasts';

const M = t.classroom.mute;

function setup(toast: MuteToast | null = null) {
  const dismiss = vi.fn();
  render(
    <MuteToasts mute={{ toast, dismiss }}>
      <p>another toast</p>
    </MuteToasts>,
  );
  return dismiss;
}

describe('MuteToasts', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('leaves the place to the room’s other toast with nothing to say', () => {
    setup();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('another toast')).toBeTruthy();
  });

  it('shows the staff action toast alone and dismisses it when its time is up', () => {
    const dismiss = setup({ message: M.micDone, tone: 'info' });
    expect(screen.getByRole('status').textContent).toContain(M.micDone);
    expect(screen.queryByText('another toast')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dismiss).toHaveBeenCalledOnce();
  });
});
