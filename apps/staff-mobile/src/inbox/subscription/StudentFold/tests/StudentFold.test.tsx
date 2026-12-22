import { fireEvent, render, screen } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { child, family, sub } from '@/inbox/subscription/people-fixtures';
import { SubscriptionPanel } from '@/inbox/subscription/SubscriptionPanel/SubscriptionPanel';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const s = t.inbox.subscription;
const unpaid = t.enums.subscriptionStatus.unpaid;
const panel = (kid = child()) =>
  render(
    <SubscriptionPanel
      data={{ pages: [{ people: family([kid]) }], pageParams: [undefined] }}
      phone="+966552147730"
    />,
  );

test('one child folds to one line: name · payment word · lessons left, beside the pill', async () => {
  await panel();
  const line = `يوسف · ${unpaid} · بقيت حلقتان`;
  expect(screen.getByRole('button', { name: `${s.showPackage} — ${line}` })).toBeTruthy();
  expect(screen.getByText(line).props.numberOfLines).toBe(1);
  expect(screen.queryByText(s.due.replace('{amount}', money(120, 'SAR')))).toBeNull();
  expect(screen.getByTestId('subscribe-action')).toBeTruthy();
});

test('a tap opens the full lines (package, payment) and a second tap folds them', async () => {
  await panel();
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${s.showPackage} — `) }));
  expect(screen.getByText(`${t.enums.packageSize['8']} · بقيت حلقتان`)).toBeTruthy();
  expect(screen.getByText(s.due.replace('{amount}', money(120, 'SAR')))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${s.hidePackage} — `) }));
  expect(screen.queryByText(s.due.replace('{amount}', money(120, 'SAR')))).toBeNull();
});

test('paid in full: no payment word in the fold', async () => {
  await panel(child({ subscription: sub({ due_amount: 0, paid_amount: 120, lessons_used: 2 }) }));
  expect(screen.getByText('يوسف · بقيت 6 حلقات')).toBeTruthy();
});

test('on a narrow phone the line shrinks and ends in an ellipsis; chevron and pill stay whole', async () => {
  await panel();
  const line = `يوسف · ${unpaid} · بقيت حلقتان`;
  expect(screen.getByTestId('student-fold')).toHaveStyle({ flexShrink: 1 });
  expect(screen.getByText(line)).toHaveStyle({ flexShrink: 1 });
  expect(screen.getByText(line).props.ellipsizeMode ?? 'tail').toBe('tail');
  expect(screen.getByTestId('button-icon')).not.toHaveStyle({ flexShrink: 1 });
  expect(screen.getByTestId('subscribe-action')).toHaveStyle({ flexShrink: 0 });
});
