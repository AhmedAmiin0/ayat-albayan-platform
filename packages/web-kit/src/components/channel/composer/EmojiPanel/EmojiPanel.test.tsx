import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EMOJI } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { EmojiPanel } from './EmojiPanel';

const panel = () => {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<EmojiPanel onPick={onPick} onClose={onClose} />);
  return { onPick, onClose };
};

describe('the emoji panel', () => {
  it('shows every shared emoji as a button in one named group', () => {
    panel();
    expect(screen.getByRole('group', { name: t.studentChannel.emoji })).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(EMOJI.length);
  });

  it('hands over the picked emoji and stays open', () => {
    const { onPick, onClose } = panel();
    const first = EMOJI[0] ?? '';
    fireEvent.click(screen.getByRole('button', { name: first }));
    expect(onPick).toHaveBeenCalledWith(first);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on escape', () => {
    const { onClose } = panel();
    fireEvent.keyDown(screen.getAllByRole('button')[0] ?? document.body, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
