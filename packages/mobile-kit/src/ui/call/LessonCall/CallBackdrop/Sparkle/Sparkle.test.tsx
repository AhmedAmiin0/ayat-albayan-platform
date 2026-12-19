import { render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { callScreenMotion } from '@ab/catalog';
import { Sparkle } from './Sparkle';

const loop = jest.spyOn(Animated, 'loop');
const delay = jest.spyOn(Animated, 'delay');
const spot = { id: 'x', top: '10%', start: '20%', lead: 500 } as const;
const hidden = { includeHiddenElements: true };

beforeEach(() => jest.clearAllMocks());

test('twinkles from its own moment, full at rest', async () => {
  await render(<Sparkle spot={spot} color="gold" still={false} />);
  expect(loop).toHaveBeenCalledTimes(1);
  expect(delay).toHaveBeenCalledWith(spot.lead);
  expect(screen.getByTestId('call-sparkle-x', hidden)).toHaveStyle({
    top: '10%',
    start: '20%',
    opacity: 1,
  });
});

test('Reduce Motion: no twinkle, the sparkle stays full', async () => {
  await render(<Sparkle spot={spot} color="gold" still />);
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByTestId('call-sparkle-x', hidden)).toHaveStyle({ opacity: 1 });
  expect(callScreenMotion.twinkle.low).toBeLessThan(1);
});
