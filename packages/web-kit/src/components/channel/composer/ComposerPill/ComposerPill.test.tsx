import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useComposer } from '@ab/web-kit/components/channel/composer/use-composer';
import { ComposerPill } from './ComposerPill';

const c = t.studentChannel;
const send = vi.fn(async () => ({}));

function Harness() {
  const s = useComposer({
    refs: { audience: 'portal', studentId: 's1' },
    draft: 'pill-test',
    send: { send, pending: false, problem: null },
    reply: { to: null, cancel: () => undefined },
  });
  return <ComposerPill s={s} />;
}

function show(pointer: 'fine' | 'coarse' = 'fine') {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === `(pointer: ${pointer})` }));
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <Harness />
    </QueryClientProvider>,
  );
  return screen.getByLabelText<HTMLTextAreaElement>(c.messageLabel);
}

afterEach(() => {
  vi.unstubAllGlobals();
  send.mockClear();
  sessionStorage.clear();
});

describe('the composer pill', () => {
  it('the emoji face opens the grid and a second click closes it', () => {
    show();
    const face = screen.getByRole('button', { name: c.emoji });
    expect(face.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(face);
    expect(screen.getByRole('group', { name: c.emoji })).toBeTruthy();
    expect(face.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(face);
    expect(screen.queryByRole('group', { name: c.emoji })).toBeNull();
  });

  it('the paperclip opens the attach card in place of the grid', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: c.emoji }));
    fireEvent.click(screen.getByRole('button', { name: c.media.attach }));
    expect(screen.getByRole('group', { name: c.media.attach })).toBeTruthy();
    expect(screen.queryByRole('group', { name: c.emoji })).toBeNull();
  });

  it('Enter sends where there is a keyboard; Shift+Enter does not', () => {
    const box = show('fine');
    fireEvent.change(box, { target: { value: 'شكرًا' } });
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true });
    expect(send).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(send).toHaveBeenCalledWith({ body: 'شكرًا', replyToId: undefined });
  });

  it("a phone's Enter is a new line, never a send", () => {
    const box = show('coarse');
    fireEvent.change(box, { target: { value: 'شكرًا' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(send).not.toHaveBeenCalled();
  });

  it('Esc in the box leaves the box and goes no further', () => {
    const box = show();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    box.focus();
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(document.activeElement).not.toBe(box);
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
  });
});
