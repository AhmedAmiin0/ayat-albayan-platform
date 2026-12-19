import { fireEvent, render, screen } from '@testing-library/react-native';
import { callScreen } from '@ab/catalog';
import { DeclinePill } from './DeclinePill';

test.each(['dark', 'light'] as const)('%s: a 44 pt named button that declines', async (s) => {
  const c = callScreen[s];
  const onDecline = jest.fn();
  await render(<DeclinePill c={c} word="رفض" label="رفض المكالمة" onDecline={onDecline} />);
  const pill = screen.getByRole('button', { name: 'رفض المكالمة' });
  expect(pill).toHaveStyle({
    minHeight: 44,
    backgroundColor: c.declineFill,
    borderColor: c.declineEdge,
  });
  expect(screen.getByText('رفض')).toHaveStyle({ color: c.declineInk });
  await fireEvent.press(pill);
  expect(onDecline).toHaveBeenCalledTimes(1);
});
