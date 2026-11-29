import { fireEvent, render, screen } from '@testing-library/react-native';
import { palette } from '../../../../theme';
import { MenuRow } from '../MenuRow';
import type { ChatIconProps } from '../../../../chat-ui/icons/IconLine';

const iconColors: string[] = [];
const Icon = ({ color }: ChatIconProps) => {
  iconColors.push(color);
  return null;
};

beforeEach(() => {
  iconColors.length = 0;
});

test('a row is a button named by its word, and a press reaches it', async () => {
  const onPress = jest.fn();
  await render(<MenuRow label="Edit" Icon={Icon} onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByText('Edit')).toBeTruthy();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('a plain row draws its icon in ink', async () => {
  await render(<MenuRow label="Edit" Icon={Icon} onPress={jest.fn()} />);
  expect(iconColors.at(-1)).toBe(palette.light.ink);
});

test('a danger row draws its icon and word in the bad colour', async () => {
  await render(<MenuRow danger label="Delete" Icon={Icon} onPress={jest.fn()} />);
  expect(iconColors.at(-1)).toBe(palette.light.bad);
  expect(JSON.stringify(screen.toJSON())).toContain(palette.light.bad);
});
