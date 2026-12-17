import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { InlineConfirm } from '@ab/web-kit/components/ui/feedback/InlineConfirm';

const draw = (more: object = {}) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(<InlineConfirm message="حذف؟" onConfirm={onConfirm} onCancel={onCancel} {...more} />);
  return { onConfirm, onCancel };
};

describe('the inline confirm on the web', () => {
  it('a group named by its question; confirm first, then cancel', () => {
    const { onConfirm, onCancel } = draw();
    const buttons = screen.getAllByRole('button');
    expect(screen.getByRole('group', { name: 'حذف؟' })).toBeTruthy();
    expect(buttons.map((b) => b.textContent)).toEqual([t.common.confirm, t.common.cancel]);
    fireEvent.click(buttons[0] as HTMLElement);
    fireEvent.click(buttons[1] as HTMLElement);
    expect([onConfirm.mock.calls.length, onCancel.mock.calls.length]).toEqual([1, 1]);
  });

  it('takes its own verbs; a busy confirm waits while cancel stays', () => {
    draw({ confirmLabel: 'حذف', cancelLabel: 'تراجع', busy: true });
    expect(screen.getByRole('button', { name: 'حذف' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'تراجع' }).hasAttribute('disabled')).toBe(false);
  });
});
