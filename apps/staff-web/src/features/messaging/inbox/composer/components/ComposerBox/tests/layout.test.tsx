import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { Harness, LABEL } from './box-harness';

const C = t.inbox.composer;
const B = t.crm.inbox.composer;

describe('ComposerBox layout', () => {
  it('the text has its own full-width row; the tools row is under it, send last', () => {
    render(<Harness />);
    const field = screen.getByRole('textbox', { name: LABEL });
    const tools = field.parentElement?.nextElementSibling;
    expect(field.className).toContain('w-full');
    const names = [...(tools?.querySelectorAll('button') ?? [])].map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(names).toEqual([B.emoji, C.attach, B.expand, B.send]);
  });

  it('offers no suggestion button and no empty slot for one', () => {
    render(<Harness />);
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('the field grows with no cap and never scrolls inside itself', () => {
    render(<Harness start={'سطر\n'.repeat(50)} />);
    const field = screen.getByRole('textbox', { name: LABEL });
    expect(field.className).toContain('overflow-y-hidden');
    expect(field.className.split(' ').some((c) => c.startsWith('max-h'))).toBe(false);
  });

  it('a long reply scrolls in its own capped area at every width, so the chat log keeps room', () => {
    render(<Harness start={'سطر\n'.repeat(50)} />);
    const area = screen.getByRole('textbox', { name: LABEL }).parentElement;
    const classes = area?.className.split(' ') ?? [];
    expect(classes).toContain('overflow-y-auto');
    expect(classes.some((c) => c.startsWith('max-h-'))).toBe(true);
    expect(classes.some((c) => c.includes(':max-h-'))).toBe(false);
  });

  it('send is the round primary icon button, off while there is nothing to send', () => {
    render(<Harness />);
    const send = screen.getByRole('button', { name: B.send });
    expect(send.className).toContain('rounded-full');
    expect(send.className).toContain('bg-primary');
    expect(send.hasAttribute('disabled')).toBe(true);
  });

  it('a composer may name its send: a text button (the note tab saves, it does not send)', () => {
    render(<Harness start="x" sendLabel={t.crm.inbox.notes.save} />);
    const save = screen.getByRole('button', { name: t.crm.inbox.notes.save });
    expect(save.textContent).toBe(t.crm.inbox.notes.save);
    expect(save.getAttribute('type')).toBe('submit');
    expect(save.querySelector('svg')).toBeNull();
    expect(screen.queryByRole('button', { name: B.send })).toBeNull();
  });
});
