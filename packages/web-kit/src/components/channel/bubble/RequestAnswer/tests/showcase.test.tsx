import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RequestAnswerShowcase } from '@ab/web-kit/components/channel/bubble/RequestAnswer/RequestAnswer.showcase';

it('draws every state in every direction and theme', () => {
  render(<RequestAnswerShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const accepts = within(frame).getAllByRole('button', { name: t.studentChannel.cards.accept });
    expect(accepts.map((b) => b.hasAttribute('disabled'))).toEqual([false, true]);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
