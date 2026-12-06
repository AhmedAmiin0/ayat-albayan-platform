import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Drawer } from './Drawer';

function renderDrawer(onClose = vi.fn()) {
  const view = render(
    <Drawer title={t.lessons.details} onClose={onClose}>
      <button type="button">{t.common.save}</button>
    </Drawer>,
  );
  return { ...view, onClose, panel: screen.getByRole('dialog', { name: t.lessons.details }) };
}

describe('Drawer (the lesson drawer frame)', () => {
  it('phones: full width and full height, the title bar pinned on top under the notch', () => {
    const { panel } = renderDrawer();
    for (const c of ['w-full', 'h-dvh', 'inset-y-0', 'overflow-y-auto', 'max-sm:shadow-none']) {
      expect(panel.className.split(' ')).toContain(c);
    }
    const header = panel.firstElementChild;
    expect(header?.className).toContain('sticky');
    expect(header?.className).toContain('env(safe-area-inset-top)');
    expect(header?.contains(screen.getByRole('button', { name: t.common.close }))).toBe(true);
    // The actions sit in the scrolling body, above the home indicator.
    expect(panel.className).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(panel.contains(screen.getByRole('button', { name: t.common.save }))).toBe(true);
  });

  it('a click on the scrim closes it, a click inside the panel does not', () => {
    const { panel, onClose } = renderDrawer();
    fireEvent.click(panel);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(panel.parentElement ?? panel);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('Esc and the close button call onClose', () => {
    const { onClose } = renderDrawer();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('locks the page scroll while open and restores it on close', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = renderDrawer();
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
