import { CHANNEL_BODY_MAX } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage } from '@ab/web-kit/components/channel/channel.fixtures';
import { ChannelComposer } from './ChannelComposer';

const c = t.studentChannel;

function show(over: { pending?: boolean; problem?: string | null; replying?: boolean } = {}) {
  const send = vi.fn(async () => ({}));
  const cancel = vi.fn();
  const to = over.replying ? channelMessage({ id: 'm1', body: 'السلام عليكم' }) : null;
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ChannelComposer
        refs={{ audience: 'portal', studentId: 's1' }}
        draft="composer-test"
        send={{ send, pending: over.pending ?? false, problem: over.problem ?? null }}
        reply={{ to, cancel }}
      />
    </QueryClientProvider>,
  );
  const box = screen.getByLabelText<HTMLTextAreaElement>(c.messageLabel);
  return { send, cancel, box, button: () => screen.getByRole('button', { name: c.send }) };
}

const typeIn = (box: HTMLTextAreaElement, value: string) =>
  fireEvent.change(box, { target: { value } });

afterEach(() => sessionStorage.clear());

describe('the chat composer', () => {
  it('an empty box cannot be sent; typed text turns send on', () => {
    const { box, button } = show();
    expect(button().hasAttribute('disabled')).toBe(true);
    typeIn(box, 'شكرًا');
    expect(button().hasAttribute('disabled')).toBe(false);
  });

  it('send posts the trimmed text with the quoted message, then empties the box', async () => {
    const { send, cancel, box, button } = show({ replying: true });
    typeIn(box, '  جزاكم الله خيرًا  ');
    fireEvent.click(button());
    expect(send).toHaveBeenCalledWith({ body: 'جزاكم الله خيرًا', replyToId: 'm1' });
    await waitFor(() => expect(box.value).toBe(''));
    expect(cancel).toHaveBeenCalled();
  });

  it('text over the limit: the note says so and send stays off', () => {
    const { box, button } = show();
    typeIn(box, 'ا'.repeat(CHANNEL_BODY_MAX + 1));
    expect(screen.getByText(c.tooLong.replace('{n}', String(CHANNEL_BODY_MAX)))).toBeTruthy();
    expect(button().hasAttribute('disabled')).toBe(true);
  });

  it('while a send is pending, send stays off', () => {
    const { send, box, button } = show({ pending: true });
    typeIn(box, 'شكرًا');
    expect(button().hasAttribute('disabled')).toBe(true);
    fireEvent.submit(box);
    expect(send).not.toHaveBeenCalled();
  });

  it('the send refusal shows above the box', () => {
    show({ problem: 'تعذّر الإرسال' });
    expect(screen.getByText('تعذّر الإرسال')).toBeTruthy();
  });

  it('the reply bar shows only while answering, and its cancel drops the reply', () => {
    const { cancel } = show({ replying: true });
    fireEvent.click(screen.getByRole('button', { name: c.reply.cancel }));
    expect(cancel).toHaveBeenCalled();
  });

  it('no reply bar when nothing is quoted', () => {
    show();
    expect(screen.queryByRole('button', { name: c.reply.cancel })).toBeNull();
  });
});
