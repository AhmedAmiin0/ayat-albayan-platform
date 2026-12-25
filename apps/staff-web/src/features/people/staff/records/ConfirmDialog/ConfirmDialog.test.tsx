import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ConfirmDialog } from '.';

const cancel = () => screen.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });

function show(write: { isPending: boolean; error: Error | null }) {
  const onClose = vi.fn();
  render(
    <ConfirmDialog title="t" text="x" yes="yes" onYes={vi.fn()} onClose={onClose} write={write} />,
  );
  const leave = () => {
    fireEvent.click(cancel());
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    fireEvent.keyDown(document, { key: 'Escape' });
  };
  return { onClose, leave };
}

describe('a change that asks first', () => {
  it('stays until the answer is there', () => {
    const { onClose, leave } = show({ isPending: true, error: null });
    expect(cancel().disabled).toBe(true);
    leave();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('can be left before it is sent and after it failed', () => {
    const { onClose, leave } = show({ isPending: false, error: new Error('down') });
    leave();
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
