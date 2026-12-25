import { act, fireEvent, screen } from '@testing-library/react-native';

const FRAME_MS = 17;

/** A press on a tab of the bar; its stack goes to its first page only one frame later. */
export async function pressTab(name: string): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name }));
  await act(async () => jest.advanceTimersByTime(FRAME_MS));
}
