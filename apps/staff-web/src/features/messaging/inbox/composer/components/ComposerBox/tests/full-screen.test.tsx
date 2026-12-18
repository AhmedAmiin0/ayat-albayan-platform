import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { Harness, LABEL, onSubmit } from './box-harness';

const W = t.inbox.composerTools;

afterEach(() => onSubmit.mockReset());

describe('ComposerBox full-screen editor', () => {
  it('opens the same draft in a tall panel; typing there is the box’s text', () => {
    render(<Harness start="أهلًا" />);
    fireEvent.click(screen.getByRole('button', { name: W.fullScreen }));
    const panel = screen.getByRole('dialog', { name: W.fullScreen });
    const big = within(panel).getByRole<HTMLTextAreaElement>('textbox', { name: LABEL });
    expect(big.value).toBe('أهلًا');
    expect(document.activeElement).toBe(big);
    expect(big.selectionStart).toBe('أهلًا'.length);
    fireEvent.change(big, { target: { value: 'أهلًا وسهلًا' } });
    fireEvent.click(within(panel).getByRole('button', { name: W.shrink }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: LABEL }).value).toBe(
      'أهلًا وسهلًا',
    );
  });

  it('its send submits the reply form', () => {
    render(<Harness start="نص طويل" />);
    fireEvent.click(screen.getByRole('button', { name: W.fullScreen }));
    const panel = screen.getByRole('dialog', { name: W.fullScreen });
    fireEvent.click(within(panel).getByRole('button', { name: t.inbox.composer.send }));
    expect(onSubmit).toHaveBeenCalledWith('نص طويل');
  });

  it('closes once a send starts', () => {
    const { rerender } = render(<Harness start="نص" />);
    fireEvent.click(screen.getByRole('button', { name: W.fullScreen }));
    rerender(<Harness start="نص" busy />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
