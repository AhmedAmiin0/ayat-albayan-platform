import en from '@ab/shared/i18n/en.json';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { ReplyFromNote } from './ReplyFromNote';

const lang = vi.hoisted(() => ({ en: false }));
vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => {
  const real = await orig<{ t: object }>();
  return {
    ...real,
    get t() {
      return lang.en ? en : real.t;
    },
  };
});

afterEach(() => {
  lang.en = false;
});

describe('ReplyFromNote', () => {
  it('an open notifications window says the reply leaves from that line', async () => {
    const { t } = await import('@ab/web-kit');
    render(<ReplyFromNote thread={thread({ session_open: true, reply_line: 'notifications' })} />);
    const note = t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);
    expect(screen.getByText(note).tagName).toBe('P');
  });

  it('nothing for a closed window, the chat line or an unknown line', () => {
    const { container } = render(
      <>
        <ReplyFromNote thread={thread({ session_open: false, reply_line: 'notifications' })} />
        <ReplyFromNote thread={thread({ session_open: true, reply_line: 'chat' })} />
        <ReplyFromNote thread={thread({ session_open: true, reply_line: null })} />
      </>,
    );
    expect(container.innerHTML).toBe('');
  });

  it('in English', () => {
    lang.en = true;
    render(<ReplyFromNote thread={thread({ session_open: true, reply_line: 'notifications' })} />);
    expect(screen.getByText('Your reply will be sent via: Notifications line')).toBeTruthy();
  });
});
