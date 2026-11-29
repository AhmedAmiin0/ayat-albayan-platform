import { fireEvent, render, screen, within } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { familyActions } from '@/features/sales/sales-money/use-sales-family-actions/family-actions';
import { familyChoices } from '@/features/sales/sales-money/use-sales-family-actions/family-choices';
import { fakeState } from './family-state.fixture';

function show(students: ReturnType<typeof student>[]) {
  const state = fakeState();
  const choices = familyChoices(students, state);
  const { primary, items } = familyActions({ students, compact: false, choices, state });
  render(
    <>
      <div role="group" aria-label="primary">
        {primary}
      </div>
      <div role="menu">{items}</div>
    </>,
  );
  const menu = () => screen.getByRole('menu').textContent;
  return { state, menu };
}

describe('familyActions', () => {
  it('a due renewal offers a new subscription and renews the only due child', () => {
    const { state, menu } = show([student({ id: 'a', renew_due: true, status: 'active' })]);
    expect(menu()).toContain(t.salesMoney.newSubscription);
    expect(menu()).not.toContain(t.salesMoney.recordTransfer);
    fireEvent.click(screen.getByRole('button', { name: t.students.renew }));
    expect(state.setOpened).toHaveBeenCalledWith({
      start: 'subscribe',
      renew: true,
      studentId: 'a',
    });
  });

  it('nothing due: the primary action opens a new subscription', () => {
    const { state } = show([student({ id: 'a', open: [OPEN_SUB] })]);
    const primary = within(screen.getByRole('group', { name: 'primary' }));
    fireEvent.click(primary.getByRole('button', { name: t.salesMoney.newSubscription }));
    expect(state.setOpened).toHaveBeenCalledWith({ start: 'subscribe' });
  });

  it('an owed package offers a transfer; one trial child opens at once', () => {
    const { state, menu } = show([student({ id: 'a', open: [OPEN_SUB] })]);
    expect(menu()).toContain(t.salesMoney.recordTransfer);
    fireEvent.click(screen.getByRole('button', { name: t.salesMoney.recordTransfer }));
    expect(state.setOpened).toHaveBeenCalledWith({ start: 'transfer' });
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.action }));
    expect(state.setTrialFor).toHaveBeenCalled();
    expect(state.setChoosing).not.toHaveBeenCalled();
  });

  it('several trial children are picked in the dialog', () => {
    const { state } = show([student({ id: 'a' }), student({ id: 'b' })]);
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.action }));
    expect(state.setChoosing).toHaveBeenCalledWith('trial');
  });
});
