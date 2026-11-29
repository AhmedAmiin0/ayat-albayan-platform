import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChannelMessageView } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage } from '@ab/web-kit/components/channel/channel.fixtures';
import { useBubbleEditing } from '@ab/web-kit/components/channel/edit/use-bubble-editing';
import { BubbleCard } from './BubbleCard';

const roles = t.studentChannel.roles;
const NOW = new Date('2026-11-29T10:00:00Z');

function Harness({ message, followUp }: { message: ChannelMessageView; followUp: boolean }) {
  const refs = { audience: 'teacher', studentId: 's1' } as const;
  const tools = useBubbleEditing({ refs, message, at: { now: NOW, mode: 'write' } });
  return <BubbleCard message={message} followUp={followUp} tools={tools} time="10:05" />;
}

const card = (message: ChannelMessageView, followUp = false) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness message={message} followUp={followUp} />
    </QueryClientProvider>,
  );

describe('BubbleCard', () => {
  it('their first message: the sender line, the body and the time', () => {
    card(
      channelMessage({
        body: 'السلام عليكم',
        mine: false,
        sender_name: 'أ. فاطمة',
        sender_role: 'teacher',
      }),
    );
    expect(screen.getByText(`· ${roles.teacher}`, { exact: false })).toBeTruthy();
    expect(screen.getByText('السلام عليكم')).toBeTruthy();
    expect(screen.getByText('10:05')).toBeTruthy();
  });

  it('a follow-up and my own message carry no sender line', () => {
    const { container, unmount } = card(
      channelMessage({ mine: false, sender_name: 'أ. فاطمة', sender_role: 'teacher' }),
      true,
    );
    expect(container.textContent).not.toContain(roles.teacher);
    unmount();
    const mine = card(channelMessage({ mine: true, sender_name: 'أنا', sender_role: 'guardian' }));
    expect(mine.container.textContent).not.toContain(roles.guardian);
    expect(mine.container.firstElementChild?.className).toContain('bg-accent');
  });

  it('a deleted message: the deleted line in place of the body, dashed', () => {
    const { container } = card(
      channelMessage({ body: 'نص محذوف', mine: false, deleted: true }),
      true,
    );
    expect(screen.getByText(t.studentChannel.actions.deleted)).toBeTruthy();
    expect(screen.queryByText('نص محذوف')).toBeNull();
    expect(container.firstElementChild?.className).toContain('border-dashed');
  });

  it('their message is raised', () => {
    const { container } = card(channelMessage({ mine: false }), true);
    expect(container.firstElementChild?.className).toContain('bg-raised');
  });
});
