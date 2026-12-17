import type { MenuOffers } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelBubbleMenu } from './ChannelBubbleMenu';

const c = t.studentChannel;
const all: MenuOffers = { reply: true, reads: true, edit: true, delete: true };
const none: MenuOffers = { reply: false, reads: false, edit: false, delete: false };

const show = (offers: MenuOffers = all) => {
  const onPick = vi.fn();
  render(<ChannelBubbleMenu offers={offers} mine onPick={onPick} />);
  return onPick;
};
const trigger = () => screen.getByRole('button', { name: c.actions.menu });

describe('ChannelBubbleMenu', () => {
  it('nothing on offer: no ⋯ at all', () => {
    show(none);
    expect(screen.queryByRole('button', { name: c.actions.menu })).toBeNull();
  });

  it('⋯ opens the offered items and closes on a second press', () => {
    show({ ...none, edit: true });
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: c.actions.edit })).toBeTruthy();
    expect(screen.queryByRole('button', { name: c.actions.deleteForAll })).toBeNull();
    fireEvent.click(trigger());
    expect(screen.queryByRole('button', { name: c.actions.edit })).toBeNull();
  });

  it('a pick closes the menu, returns focus to ⋯ and runs the pick', () => {
    const onPick = show();
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('button', { name: c.actions.deleteForAll }));
    expect(onPick).toHaveBeenCalledWith('delete');
    expect(screen.queryByRole('button', { name: c.actions.edit })).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('Esc on an item closes the menu with focus back on ⋯, picking nothing', () => {
    const onPick = show();
    fireEvent.click(trigger());
    fireEvent.keyDown(screen.getByRole('button', { name: c.actions.edit }), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: c.actions.edit })).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(onPick).not.toHaveBeenCalled();
  });
});
