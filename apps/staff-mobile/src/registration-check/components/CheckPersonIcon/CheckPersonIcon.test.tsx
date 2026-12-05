import { render } from '@testing-library/react-native';
import { CheckPersonIcon } from './CheckPersonIcon';

const drawn = async (size?: number) =>
  JSON.stringify((await render(<CheckPersonIcon color="red" size={size} />)).toJSON());

test('draws the person-with-check glyph', async () => {
  expect(await drawn()).toContain('m15 19 2 2 4-4.5');
});

test('takes the size it is given, 22 by default', async () => {
  expect(await drawn()).toContain('22');
  expect(await drawn(30)).toContain('30');
});
