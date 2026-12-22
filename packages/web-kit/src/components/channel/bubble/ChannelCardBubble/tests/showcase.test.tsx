import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelCardBubbleShowcase } from '@ab/web-kit/components/channel/bubble/ChannelCardBubble/ChannelCardBubble.showcase';

it('draws every card in every direction and theme, answers only where given', () => {
  render(<ChannelCardBubbleShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const cards = within(frame)
      .getAllByRole('group')
      .filter((g) => g.parentElement === frame);
    expect(cards).toHaveLength(9);
    expect(
      within(frame).getAllByRole('button', { name: t.studentChannel.cards.accept }),
    ).toHaveLength(2);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
