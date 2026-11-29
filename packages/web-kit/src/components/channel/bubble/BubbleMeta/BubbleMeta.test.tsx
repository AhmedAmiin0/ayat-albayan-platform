import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage } from '@ab/web-kit/components/channel/channel.fixtures';
import { BubbleMeta } from './BubbleMeta';

const c = t.studentChannel;

describe('BubbleMeta', () => {
  it('my stored message: the time and one tick for sent', () => {
    render(
      <BubbleMeta message={channelMessage({ mine: true, read_by_all: false })} time="10:05" />,
    );
    expect(screen.getByText('10:05')).toBeTruthy();
    expect(screen.getByRole('img', { name: c.sent }).getAttribute('data-ticks')).toBe('sent');
  });

  it('read by everyone: the read ticks', () => {
    render(<BubbleMeta message={channelMessage({ mine: true, read_by_all: true })} time="10:05" />);
    expect(screen.getByRole('img', { name: c.readByAll }).getAttribute('data-ticks')).toBe('read');
  });

  it('still sending: «sending» in place of the time, and the clock', () => {
    render(<BubbleMeta message={channelMessage({ id: 'pending:x', mine: true })} time="10:05" />);
    expect(screen.queryByText('10:05')).toBeNull();
    expect(screen.getByText(c.sending)).toBeTruthy();
    expect(screen.getByRole('img', { name: c.pending }).getAttribute('data-ticks')).toBe('queued');
  });

  it('their message: no ticks; an edited one says so', () => {
    render(<BubbleMeta message={channelMessage({ mine: false, edited: true })} time="09:00" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText(c.actions.edited)).toBeTruthy();
  });
});
