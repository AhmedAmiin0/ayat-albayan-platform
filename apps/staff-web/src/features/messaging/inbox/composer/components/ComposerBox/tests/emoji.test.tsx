import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { Harness, LABEL } from './box-harness';

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: LABEL });

describe('ComposerBox emoji', () => {
  it('opens the grid and puts a pick at the caret, keeping the grid open', () => {
    render(<Harness start="السلام عليكم" />);
    field().setSelectionRange(6, 6);
    const button = screen.getByRole('button', { name: t.crm.inbox.composer.emoji });
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '🌹' }));
    expect(field().value).toBe('السلام🌹 عليكم');
    expect(screen.getByRole('group', { name: t.studentChannel.emoji })).toBeTruthy();
  });

  it('Esc closes the grid', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.emoji }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: t.studentChannel.emoji })).toBeNull();
  });
});
