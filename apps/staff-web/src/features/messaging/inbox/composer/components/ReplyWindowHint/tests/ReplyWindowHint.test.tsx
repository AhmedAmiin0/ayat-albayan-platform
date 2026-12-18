import { currentServerNow } from '@ab/client-core';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { ReplyWindowHint } from '@/features/messaging/inbox/composer/components/ReplyWindowHint';

const ago = (minutes: number) =>
  new Date(currentServerNow().getTime() - minutes * 60_000).toISOString();

const words = (hours: number, minutes: number) =>
  t.inbox.composerTools.windowLeft
    .replace('{hours}', String(hours))
    .replace('{minutes}', String(minutes));

describe('ReplyWindowHint', () => {
  it('an open window says the hours and minutes left, then template only', () => {
    render(<ReplyWindowHint thread={thread({ session_open: true, last_inbound_at: ago(172) })} />);
    expect(screen.getByText(words(21, 8))).toBeTruthy();
  });

  it('a closed window says nothing here (the reopen bar speaks)', () => {
    const { container } = render(
      <ReplyWindowHint thread={thread({ session_open: false, last_inbound_at: ago(172) })} />,
    );
    expect(container.textContent).toBe('');
  });

  it('past 24 h on the server clock, before the thread refreshed: nothing either', () => {
    const { container } = render(
      <ReplyWindowHint thread={thread({ session_open: true, last_inbound_at: ago(25 * 60) })} />,
    );
    expect(container.textContent).toBe('');
  });
});
