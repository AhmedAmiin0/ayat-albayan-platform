import { render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { callScreen } from '@ab/catalog';
import { CallHeader } from './CallHeader';

const loop = jest.spyOn(Animated, 'loop');
const c = callScreen.light;

beforeEach(() => jest.clearAllMocks());

test('the academy line in its ink and the live line beside a glowing dot', async () => {
  await render(<CallHeader c={c} still={false} academy="آيات البيان" live="جارية" />);
  expect(screen.getByText('آيات البيان')).toHaveStyle({ color: c.academy });
  expect(screen.getByText('جارية')).toHaveStyle({ color: c.muted });
  expect(screen.getByTestId('call-live-dot')).toHaveStyle({
    backgroundColor: c.liveDot,
    boxShadow: `0 0 0 4px ${c.liveGlow}`,
  });
  expect(loop).toHaveBeenCalledTimes(1);
});

test('Reduce Motion: the dot stays fully lit, nothing loops', async () => {
  await render(<CallHeader c={c} still academy="a" live="b" />);
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByTestId('call-live-dot')).toHaveStyle({ opacity: 1 });
});
