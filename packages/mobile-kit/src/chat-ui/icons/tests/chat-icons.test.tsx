import { render, screen } from '@testing-library/react-native';
import { CloseIcon } from '../CloseIcon';
import { MicIcon } from '../MicIcon';
import { PauseIcon } from '../PauseIcon';
import { PlayIcon } from '../PlayIcon';
import { ReplyIcon } from '../ReplyIcon';
import { IconLine } from '../IconLine';

const drawn = () => JSON.stringify(screen.toJSON());

test('IconLine draws its path in the colour, hidden from screen readers', async () => {
  await render(<IconLine color="red" d="M1 1h2" />);
  expect(drawn()).toContain('"d":"M1 1h2"');
  expect(drawn()).toContain('"accessibilityElementsHidden":true');
  expect(drawn()).toContain('"importantForAccessibility":"no-hide-descendants"');
});

test('IconLine is 22 pt unless given a size', async () => {
  await render(<IconLine color="red" d="M1 1h2" />);
  expect(drawn()).toContain('"width":22');
  await render(<IconLine color="red" size={30} d="M1 1h2" />);
  expect(drawn()).toContain('"width":30');
});

test.each([
  ['play', PlayIcon, 'M7 4.5v15l12-7.5-12-7.5Z'],
  ['pause', PauseIcon, 'M8 5v14M16 5v14'],
  ['close', CloseIcon, 'M6 6l12 12M18 6 6 18'],
])('the %s icon draws its own path and is never mirrored', async (_name, Icon, d) => {
  await render(<Icon color="black" />);
  expect(drawn()).toContain(`"d":"${d}"`);
  expect(drawn()).not.toContain('scaleX');
});

test('the mic icon draws a microphone at the given size, never mirrored', async () => {
  await render(<MicIcon color="black" size={18} />);
  expect(drawn()).toContain('"d":"M12 3a3 3 0 0 1 3 3v6');
  expect(drawn()).toContain('"width":18');
  expect(drawn()).not.toContain('scaleX');
});

test('the reply icon is mirrored in RTL', async () => {
  await render(<ReplyIcon color="black" />);
  expect(drawn()).toContain('"d":"M10 7 4 12l6 5M4 12h10a6 6 0 0 1 6 6"');
  expect(drawn()).toContain('"scaleX":-1');
});
