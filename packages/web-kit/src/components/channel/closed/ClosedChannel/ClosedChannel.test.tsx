import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClosedChannel } from './ClosedChannel';

const c = t.studentChannel;

describe('ClosedChannel: the card before the chat opens', () => {
  it('before the subscription: the heading, the card title, its body and three steps', () => {
    render(<ClosedChannel label="chat" name="Omar" reason="not_subscribed" />);
    expect(screen.getByRole('region', { name: 'chat' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Omar' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: c.closedCard.title })).toBeTruthy();
    expect(screen.getByText(c.closedCard.body)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('status').textContent).toBe(c.closedReasons.not_subscribed);
  });

  it('no reason is read as before the subscription', () => {
    render(<ClosedChannel label="chat" name="" />);
    expect(screen.getByRole('status').textContent).toBe(c.closedReasons.not_subscribed);
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('the chat switched off: its reason as the title, no body and no steps', () => {
    render(<ClosedChannel label="chat" name="Omar" reason="family_chat_off" />);
    const title = screen.getByRole('heading', { level: 3 });
    expect(title.textContent).toBe(c.closedReasons.family_chat_off);
    expect(screen.queryByText(c.closedCard.body)).toBeNull();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
