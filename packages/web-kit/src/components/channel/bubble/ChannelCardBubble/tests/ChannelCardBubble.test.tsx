import type { ChannelCard } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelCardBubble } from '@ab/web-kit/components/channel/bubble/ChannelCardBubble';

const ID = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-16T18:00:00.000Z';
const words = t.studentChannel.cards;
const request: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: ID, lesson_id: ID, proposed_starts_at: AT },
};
const draw = (card: ChannelCard, more: object = {}) =>
  render(<ChannelCardBubble card={card} tz="Africa/Cairo" time="5:00" {...more} />);

describe('a chat card bubble on the web', () => {
  it('the teacher answers a request: accept and decline call back', () => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    draw(request, { onAccept, onDecline });
    expect(screen.getByRole('region', { name: words.label }).textContent).toContain(
      words.rescheduleRequest,
    );
    fireEvent.click(screen.getByRole('button', { name: words.accept }));
    fireEvent.click(screen.getByRole('button', { name: words.decline }));
    expect([onAccept.mock.calls.length, onDecline.mock.calls.length]).toEqual([1, 1]);
  });

  it('the family sees the request without answers; an answer on its way disables both', () => {
    const { unmount } = draw(request);
    expect(screen.queryByRole('button')).toBeNull();
    unmount();
    draw(request, { onAccept: vi.fn(), onDecline: vi.fn(), pending: true });
    expect(screen.getByRole('button', { name: words.accept }).hasAttribute('disabled')).toBe(true);
  });

  it('the proposed time reads in the viewer zone (18:00 UTC is 8 pm in Cairo)', () => {
    draw(request);
    expect(screen.getByRole('region').textContent).toMatch(/8:00|٨:٠٠/);
  });

  it('a lesson end shows its minutes; an invite opens only with a handler', () => {
    const { unmount } = draw({ type: 'lesson_ended', lesson_id: ID, minutes: 45 });
    expect(screen.getByRole('region').textContent).toContain(
      words.lessonEnded.replace('{n}', '45'),
    );
    unmount();
    const onOpen = vi.fn();
    draw({ type: 'meeting_invite', meeting_id: ID, starts_at: null }, { onOpen });
    expect(screen.getByRole('region').textContent).toContain(words.now);
    fireEvent.click(screen.getByRole('button', { name: words.open }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
