import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage } from '@ab/web-kit/components/channel/channel.fixtures';
import { ReplyBar } from './ReplyBar';

const c = t.studentChannel;
const heading = (name: string) => c.reply.replyingTo.replace('{name}', name);

describe('the reply bar', () => {
  it('names the writer and quotes the words', () => {
    const to = channelMessage({ sender_name: 'أ. فاطمة', body: 'أحسنت' });
    render(<ReplyBar to={to} onCancel={() => undefined} />);
    expect(screen.getByText(heading('أ. فاطمة'))).toBeTruthy();
    expect(screen.getByText('أحسنت')).toBeTruthy();
  });

  it('falls back to the role and the message kind when they are empty', () => {
    const to = channelMessage({ sender_name: '', sender_role: 'teacher', body: '', kind: 'photo' });
    render(<ReplyBar to={to} onCancel={() => undefined} />);
    expect(screen.getByText(heading(c.roles.teacher))).toBeTruthy();
    expect(screen.getByText(c.kinds.photo)).toBeTruthy();
  });

  it('its cancel drops the reply', () => {
    const onCancel = vi.fn();
    render(<ReplyBar to={channelMessage()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: c.reply.cancel }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
