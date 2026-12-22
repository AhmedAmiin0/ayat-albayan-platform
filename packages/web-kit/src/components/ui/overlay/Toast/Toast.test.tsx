import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Toast } from './Toast';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it('is a status message that dismisses itself after 5s', () => {
    const onDismiss = vi.fn();
    render(<Toast message={t.students.created} onDismiss={onDismiss} />);
    expect(screen.getByRole('status').textContent).toBe(t.students.created);
    act(() => void vi.advanceTimersByTime(4999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('stays while hovered and runs its action', () => {
    const onDismiss = vi.fn();
    const onClick = vi.fn();
    render(<Toast message={t.common.error} tone="error" onDismiss={onDismiss} action={{ label: t.common.back, onClick }} />);
    fireEvent.mouseEnter(screen.getByRole('status'));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t.common.back }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('gives its action a 44 px target on a phone, 36 px from 640 px up', () => {
    const action = { label: t.common.back, onClick: vi.fn() };
    render(<Toast message={t.students.created} onDismiss={vi.fn()} action={action} />);
    const button = screen.getByRole('button', { name: t.common.back });
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('sm:min-h-9');
  });
  it('restarts the countdown when the pointer leaves', () => {
    const onDismiss = vi.fn();
    render(<Toast message={t.students.created} onDismiss={onDismiss} duration={1000} />);
    fireEvent.mouseEnter(screen.getByRole('status'));
    act(() => void vi.advanceTimersByTime(5000));
    fireEvent.mouseLeave(screen.getByRole('status'));
    act(() => void vi.advanceTimersByTime(999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('never dismisses itself without onDismiss and has no action button', () => {
    render(<Toast message={t.students.created} />);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
