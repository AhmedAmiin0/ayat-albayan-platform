import { act, screen } from '@testing-library/react-native';

/**
 * Touches a button now, and again whenever asked: with the handler as it was drawn for the first
 * touch, as one that the phone took before it drew what came of that one.
 */
export async function touched(name: string): Promise<{ again: () => Promise<void> }> {
  const button = await screen.findByRole('button', { name, disabled: false });
  const { onClick, onPress = onClick } = button.props;
  const touch = () => act(async () => void onPress({}));
  await touch();
  return { again: touch };
}
