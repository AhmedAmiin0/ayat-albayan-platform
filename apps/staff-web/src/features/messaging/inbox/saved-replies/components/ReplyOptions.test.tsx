import type { SavedReply } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReplyOptions } from './ReplyOptions';

const reply: SavedReply = {
  id: 'r-1',
  scope: 'mine',
  title: 'hello',
  body: 'text',
  attachment: null,
  position: 0,
  updated_at: '2026-01-01T00:00:00Z',
};

describe('ReplyOptions', () => {
  it('keeps each option focusable by script only, so the box keeps the keyboard', () => {
    render(
      <ReplyOptions
        id="list"
        replies={[reply]}
        query=""
        active={0}
        onActive={vi.fn()}
        onPick={vi.fn()}
      />,
    );
    expect(screen.getByRole('option').getAttribute('tabindex')).toBe('-1');
  });
});
