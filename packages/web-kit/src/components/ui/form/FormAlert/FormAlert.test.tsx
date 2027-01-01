import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import { FormAlert } from './FormAlert';

describe('FormAlert', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is a role=alert with the struck glyph, not colour alone', () => {
    render(<FormAlert className="mt-4">{t.common.error}</FormAlert>);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(t.common.error);
    expect(alert.className).toContain('bg-danger-soft');
    expect(alert.className).toContain('mt-4');
    expect(alert.querySelector('[data-glyph]')?.getAttribute('data-glyph')).toBe('struck');
  });

  /** The body shows 100 to 500 of the window; the line is drawn from `top`, 40 high. */
  const drawnAt = (top: number) =>
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.role === 'alert' ? new DOMRect(0, top, 300, 40) : new DOMRect(0, 100, 300, 400);
    });

  it.each([
    ['under the footer: the body scrolls down to it', 612, 152],
    ['above, scrolled past: the body scrolls back up', 40, -60],
    ['in sight: nothing moves', 300, 0],
  ])('%s', (_where, top, moved) => {
    drawnAt(top);
    const inDialog = (text: string) => (
      <Dialog title="t" onClose={vi.fn()}>
        {text && <FormAlert>{text}</FormAlert>}
      </Dialog>
    );
    const { rerender } = render(inDialog(''));
    const body = document.querySelector('[data-dialog-body]') ?? document.body;
    body.scrollTop = 200;
    rerender(inDialog('1'));
    rerender(inDialog('2'));
    expect(body.scrollTop).toBe(200 + moved);
  });

  it('is drawn on a page without a dialog as before', () => {
    drawnAt(900);
    render(<FormAlert>1</FormAlert>);
    expect(document.documentElement.scrollTop).toBe(0);
  });
});
