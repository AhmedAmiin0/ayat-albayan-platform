import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClosedSteps } from './ClosedSteps';

const card = t.studentChannel.closedCard;

describe('ClosedSteps: what is left before the chat opens', () => {
  it('a done step says done, the current one is marked, a later one shows its number', () => {
    render(
      <ClosedSteps
        steps={[
          { key: 'subscribe', state: 'done' },
          { key: 'teacher', state: 'current' },
          { key: 'open', state: 'pending' },
        ]}
      />,
    );
    const rows = screen.getAllByRole('listitem');
    const [done = '', current = '', pending = ''] = rows.map((li) => li.textContent);
    expect(done).toContain(card.steps.subscribe);
    expect(done).toContain(card.done);
    expect(done).not.toContain(card.current);
    expect(within(rows[1] ?? document.body).getByText(card.current)).toBeTruthy();
    expect(current).toContain(card.notes.teacher);
    expect(pending).toContain('3');
    expect(pending).toContain(card.notes.open);
    expect(pending).not.toContain(card.current);
  });

  it('no steps: an empty list', () => {
    render(<ClosedSteps steps={[]} />);
    expect(screen.getByRole('list').children).toHaveLength(0);
  });
});
