import type { ChannelReads } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage } from '@ab/web-kit/testing';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { ReadsDialog } from './ReadsDialog';

const reads = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/components/channel/api', async (orig) => ({
  ...(await orig<object>()),
  channelCalls: { portal: { reads } },
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: {} }));

const r = t.studentChannel.reads;
const answer: ChannelReads = {
  read: [{ name: 'Sara', role: 'teacher', at: '2026-10-27T10:05:00.000Z' }],
  unread: [{ name: 'Omar', role: 'guardian' }],
};
const show = (onClose = vi.fn(), body = 'hello there') =>
  renderWithClient(
    <ReadsDialog
      refs={{ audience: 'portal', studentId: 's1' }}
      message={channelMessage({ id: 'm9', body })}
      tz="Asia/Riyadh"
      now={new Date('2026-10-27T12:00:00.000Z')}
      onClose={onClose}
    />,
  );

describe('ReadsDialog: who read a message', () => {
  afterEach(() => reads.mockReset());

  it('loaded: the body, then the read list with times and the unread list without', async () => {
    reads.mockResolvedValue(answer);
    show();
    expect(await screen.findByText(r.read)).toBeTruthy();
    expect(screen.getByText(r.unread)).toBeTruthy();
    expect(screen.getByText('hello there')).toBeTruthy();
    const [sara, omar] = screen.getAllByRole('listitem');
    expect(sara?.textContent).toMatch(/\d/);
    expect(omar?.textContent).not.toMatch(/\d/);
    expect(reads).toHaveBeenCalledWith({ studentId: 's1', messageId: 'm9' });
  });

  it('a failed read: the alert, no lists', async () => {
    reads.mockRejectedValue(new Error('down'));
    show();
    expect(await screen.findByText(r.failed)).toBeTruthy();
    expect(screen.queryByText(r.read)).toBeNull();
  });

  it('no body: no quoted line; close calls onClose', async () => {
    reads.mockResolvedValue(answer);
    const onClose = vi.fn();
    show(onClose, '');
    await screen.findByText(r.read);
    expect(screen.queryByText('hello there')).toBeNull();
    const footer = screen
      .getAllByRole('button', { name: t.common.close })
      .find((b) => b.textContent === t.common.close);
    fireEvent.click(footer ?? document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
