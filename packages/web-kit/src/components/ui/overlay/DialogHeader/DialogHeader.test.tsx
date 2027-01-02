import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DialogHeader } from './DialogHeader';

const ids = { titleId: 'dlg-title', descId: 'dlg-desc' };

describe('DialogHeader (the dialog title row)', () => {
  it('names the title by its id and closes from the close button', () => {
    const onClose = vi.fn();
    render(<DialogHeader title="حذف الحلقة" {...ids} onClose={onClose} />);
    expect(screen.getByRole('heading', { level: 2, name: 'حذف الحلقة' }).id).toBe('dlg-title');
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('while it is held the close button is off', () => {
    const onClose = vi.fn();
    render(<DialogHeader title="حذف" {...ids} onClose={onClose} held />);
    const close = screen.getByRole('button', { name: t.common.close });
    expect(close.matches(':disabled')).toBe(true);
    fireEvent.click(close);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows the description under its id only when one is given', () => {
    const { rerender, container } = render(<DialogHeader title="حذف" {...ids} onClose={vi.fn()} />);
    expect(container.querySelector('#dlg-desc')).toBeNull();
    rerender(<DialogHeader title="حذف" {...ids} onClose={vi.fn()} description="لا رجعة فيه" />);
    expect(container.querySelector('#dlg-desc')?.textContent).toBe('لا رجعة فيه');
  });

  it('draws the glyph tile only with a glyph and keeps the caller classes', () => {
    const { rerender, container } = render(
      <DialogHeader title="دفع" {...ids} onClose={vi.fn()} className="sheet-bar" />,
    );
    const row = container.querySelector('[data-dialog-header]');
    expect(row?.className).toContain('sheet-bar');
    expect(row?.querySelectorAll('span.rounded-full')).toHaveLength(0);
    rerender(
      <DialogHeader title="دفع" {...ids} onClose={vi.fn()} glyph={{ tone: 'ok', shape: 'fill' }} />,
    );
    expect(row?.querySelectorAll('span.rounded-full')).toHaveLength(1);
  });

  it('wraps a long unbroken title rather than run under the close button', () => {
    render(<DialogHeader title={'س'.repeat(60)} {...ids} onClose={vi.fn()} />);
    expect(screen.getByText('س'.repeat(60)).className).toContain('wrap-anywhere');
  });
});
