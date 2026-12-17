import { fireEvent, render, screen } from '@testing-library/react-native';
import { VoiceButton } from '../VoiceButton';

const HIDDEN = { includeHiddenElements: true };

type Shown = Partial<Parameters<typeof VoiceButton>[0]>;

async function show(p: Shown = {}) {
  const onPress = jest.fn();
  const onLongPress = jest.fn();
  await render(
    <VoiceButton playing={false} busy={false} label="play" {...{ onPress, onLongPress, ...p }} />,
  );
  return { onPress, onLongPress, button: screen.getByRole('button', { name: p.label ?? 'play' }) };
}

test('a press and a long press reach their handlers', async () => {
  const { onPress, onLongPress, button } = await show();
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalled();
  await fireEvent(button, 'longPress');
  expect(onLongPress).toHaveBeenCalled();
});

test('busy shows the ring in place of the icon and says so', async () => {
  const { button } = await show({ busy: true, label: 'loading' });
  expect(button.props.accessibilityState).toMatchObject({ busy: true });
  expect(screen.getByTestId('media-spinner', HIDDEN)).toBeTruthy();
});

test('playing and paused draw different glyphs, with no ring', async () => {
  await show({ playing: true, label: 'pause' });
  const pause = JSON.stringify(screen.toJSON());
  await show({ playing: false, label: 'play' });
  expect(JSON.stringify(screen.toJSON())).not.toBe(pause);
  expect(screen.queryByTestId('media-spinner', HIDDEN)).toBeNull();
});
