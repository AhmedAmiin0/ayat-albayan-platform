import { DISCOUNTS } from '@ab/money';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { INITIAL_PRICING } from './pricing-form';
import { PricingFields } from './PricingFields';

describe('PricingFields discount', () => {
  it('admin: a free 0–100 number, no pills', () => {
    const set = vi.fn();
    render(<PricingFields form={INITIAL_PRICING} set={set} />);
    fireEvent.change(screen.getByRole('spinbutton', { name: t.subscriptions.discount }), { target: { value: '23' } });
    expect(set).toHaveBeenCalledWith({ discount: 23 });
    expect(screen.queryByRole('group', { name: t.subscriptions.discount })).toBeNull();
  });

  it('with discounts: only those pills, the chosen one pressed, no number input', () => {
    const set = vi.fn();
    render(
      <PricingFields form={{ ...INITIAL_PRICING, discount: 5 }} set={set} discounts={DISCOUNTS} />,
    );
    expect(screen.queryByRole('spinbutton', { name: t.subscriptions.discount })).toBeNull();
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(3);
    expect(screen.getByRole('button', { pressed: true }).textContent).toBe(t.pricing.discounts['5']);
    fireEvent.click(screen.getByRole('button', { name: t.pricing.discounts['15'] }));
    expect(set).toHaveBeenCalledWith({ discount: 15 });
  });
});

describe('PricingFields duration', () => {
  it('weekly offers 90 minutes too, and the select stays open', () => {
    render(<PricingFields form={{ ...INITIAL_PRICING, pkg: 'weekly', duration: 90 }} set={vi.fn()} />);
    const select = screen.getByRole('combobox', { name: t.subscriptions.duration });
    expect(select.hasAttribute('disabled')).toBe(false);
    expect(within(select).getByRole('option', { name: t.pricing.durations['90'] })).toBeTruthy();
  });

  it('another package has no 90 minutes; picking weekly sets 90', () => {
    const set = vi.fn();
    render(<PricingFields form={INITIAL_PRICING} set={set} />);
    const select = screen.getByRole('combobox', { name: t.subscriptions.duration });
    expect(within(select).queryByRole('option', { name: t.pricing.durations['90'] })).toBeNull();
    fireEvent.change(screen.getByRole('combobox', { name: t.subscriptions.package }), { target: { value: 'weekly' } });
    expect(set).toHaveBeenCalledWith({ pkg: 'weekly', duration: 90 });
  });

  it('no length chosen: the select asks for one and says why; a pick sets it', () => {
    const set = vi.fn();
    render(<PricingFields form={{ ...INITIAL_PRICING, duration: null }} set={set} />);
    const select = screen.getByRole('combobox', { name: t.subscriptions.duration });
    expect(select).toHaveProperty('value', '');
    expect(within(select).getByRole('option', { name: t.pricing.durationLabel })).toBeTruthy();
    expect(screen.getByText(t.pricing.durationOpen)).toBeTruthy();
    fireEvent.change(select, { target: { value: '60' } });
    expect(set).toHaveBeenCalledWith({ duration: 60 });
  });
});
