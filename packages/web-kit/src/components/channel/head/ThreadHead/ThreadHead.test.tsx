import type { ChannelParticipantView } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage, channelPage } from '@ab/web-kit/testing';
import { ThreadHead } from './ThreadHead';

vi.mock('@ab/web-kit/components/channel/presence/ChannelPresenceLine', () => ({
  ChannelPresenceLine: () => <p data-testid="presence" />,
}));

const c = t.studentChannel;
const member = (name: string, over: Partial<ChannelParticipantView> = {}) => ({
  name,
  role: 'guardian' as const,
  me: false,
  ...over,
});
const show = (title: string, pages = [channelPage()]) =>
  render(
    <ThreadHead
      title={title}
      pages={pages}
      refs={{ audience: 'portal', studentId: 's1' }}
      tz="Asia/Riyadh"
      now={new Date('2026-10-27T12:00:00.000Z')}
    />,
  );

describe('ThreadHead: the chat header', () => {
  it('members: the title, the others then the viewer, the teacher as the face', () => {
    const participants = [
      member('Sara', { role: 'teacher' }),
      member('Omar'),
      member('Me', { me: true }),
    ];
    const { container } = show('Chat', [channelPage({ participants })]);
    expect(screen.getByRole('heading', { name: 'Chat' })).toBeTruthy();
    expect(screen.getByTestId('channel-people').textContent).toBe(
      ['Sara', 'Omar', c.you].join(c.namesJoin),
    );
    expect(container.querySelector('header > :first-child')?.textContent).toContain('S');
    expect(screen.getByTestId('presence')).toBeTruthy();
  });

  it('no members from an older api: the other senders name the line', () => {
    const messages = [channelMessage({ sender_name: 'Hind' }), channelMessage({ mine: true })];
    show('', [channelPage({ messages })]);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByTestId('channel-people').textContent).toBe(
      ['Hind', c.you].join(c.namesJoin),
    );
  });

  it('nobody else known: no face and no people line', () => {
    const { container } = show('Chat', []);
    expect(screen.queryByTestId('channel-people')).toBeNull();
    expect(container.querySelector('header [data-avatar-tone]')).toBeNull();
    expect(screen.getByRole('button', { name: c.mediaTabs.open })).toBeTruthy();
    expect(container.querySelector('header')?.children).toHaveLength(2);
  });
});
