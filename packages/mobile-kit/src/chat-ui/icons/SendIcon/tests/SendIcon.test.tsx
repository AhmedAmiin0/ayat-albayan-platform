import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SendIcon } from '../SendIcon';

// Arabic (RTL via jest.setup): send sits at the inline-end (left) and the plane points left.
test('SendIcon is mirrored in RTL', async () => {
  await render(<SendIcon color="#000" />);
  expect(StyleSheet.flatten(screen.getByTestId('send-icon').props.style).transform).toEqual([
    { scaleX: -1 },
  ]);
});

test('SendIcon is 20 pt unless given a size', async () => {
  await render(<SendIcon color="#000" />);
  expect(JSON.stringify(screen.toJSON())).toContain('"width":20');
  await render(<SendIcon color="#000" size={28} />);
  expect(JSON.stringify(screen.toJSON())).toContain('"width":28');
});
