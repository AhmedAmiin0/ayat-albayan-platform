import { t } from '@ab/web-kit';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DurationField } from './DurationField';

const select = () => screen.getByRole('combobox', { name: t.subscriptions.duration });
const lengths = () =>
  within(select())
    .getAllByRole('option')
    .map((o) => o.textContent);

it('while none is chosen it asks for a length and says why; a pick hands it over', () => {
  const onChange = vi.fn();
  render(<DurationField pkg="standard" value={null} onChange={onChange} />);
  expect(select()).toHaveProperty('value', '');
  expect(lengths()).toContain(t.pricing.durationLabel);
  expect(screen.getByText(t.pricing.durationOpen)).toBeTruthy();
  fireEvent.change(select(), { target: { value: '60' } });
  expect(onChange).toHaveBeenCalledWith(60);
});

it('with a length chosen: only the lengths the package is sold at', () => {
  const { rerender } = render(<DurationField pkg="weekly" value={90} onChange={vi.fn()} />);
  expect(select()).toHaveProperty('value', '90');
  expect(lengths()).toContain(t.pricing.durations['90']);
  expect(lengths()).not.toContain(t.pricing.durationLabel);
  expect(screen.queryByText(t.pricing.durationOpen)).toBeNull();
  rerender(<DurationField pkg="standard" value={45} onChange={vi.fn()} />);
  expect(lengths()).not.toContain(t.pricing.durations['90']);
});
