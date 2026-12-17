import { render, screen } from '@testing-library/react-native';
import { PlayerIcon } from '../PlayerIcon';

const PATHS = [
  ['play', 'M8 5v14l11-7z'],
  ['pause', 'M7 5h4v14H7zM13 5h4v14h-4z'],
  ['back', 'M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z'],
  ['forward', 'M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z'],
] as const;

const drawn = () => JSON.stringify(screen.toJSON());

test.each(PATHS)('%s draws its own path, hidden from screen readers', async (name, d) => {
  await render(<PlayerIcon name={name} color="black" />);
  expect(drawn()).toContain(`"d":"${d}"`);
  expect(drawn()).toContain('"accessibilityElementsHidden":true');
});

test('the size defaults to 24', async () => {
  await render(<PlayerIcon name="play" color="black" />);
  expect(drawn()).toContain('"width":24');
});

test('the size follows the prop', async () => {
  await render(<PlayerIcon name="play" color="black" size={32} />);
  expect(drawn()).toContain('"width":32');
});
