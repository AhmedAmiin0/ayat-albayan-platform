import { render, screen } from '@testing-library/react-native';
import { Animated, Easing } from 'react-native';
import { callScreen, callScreenMotion } from '@ab/catalog';
import { MihrabFrame } from '../MihrabFrame';

const timing = jest.spyOn(Animated, 'timing');
const delay = jest.spyOn(Animated, 'delay');
const loop = jest.spyOn(Animated, 'loop');
const hidden = { includeHiddenElements: true };
const c = callScreen.dark;
const { rosette, swing, glow, pulse } = callScreenMotion;

beforeEach(() => jest.clearAllMocks());

const frame = (still: boolean) => (
  <MihrabFrame c={c} still={still} letter="م" avatarLabel="صورة محمد" />
);

test('the rosette turns linearly once in 90 s; the lantern swings and glows', async () => {
  await render(frame(false));
  const configs = timing.mock.calls.map(([, config]) => config);
  expect(configs).toContainEqual(
    expect.objectContaining({ duration: rosette.ms, easing: Easing.linear, toValue: 1 }),
  );
  const durations = configs.map((config) => config.duration);
  expect(durations).toEqual(expect.arrayContaining([swing.ms, glow.ms, pulse.ms]));
  expect(loop).toHaveBeenCalledTimes(5);
});

test('the second ring pulse starts half a beat after the first', async () => {
  await render(frame(false));
  expect(delay).toHaveBeenCalledWith(pulse.delay);
  expect(screen.getAllByTestId(/^call-pulse-/, hidden)).toHaveLength(2);
});

test('the lantern pivots at the top of its chain', async () => {
  await render(frame(false));
  expect(screen.getByTestId('call-lantern', hidden)).toHaveStyle({ transformOrigin: 'top' });
});

test('Reduce Motion: nothing loops; the lantern hangs straight and lit, the rings rest', async () => {
  await render(frame(true));
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByTestId('call-lantern', hidden)).toHaveStyle({
    transform: [{ rotate: '0deg' }],
  });
  expect(screen.getByTestId('call-lantern-glow', hidden)).toHaveStyle({ opacity: glow.high });
  expect(screen.getByTestId('call-pulse-1', hidden)).toHaveStyle({ transform: [{ scale: 1 }] });
});
