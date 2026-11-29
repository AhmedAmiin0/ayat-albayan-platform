import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { PhotoBubble } from '../PhotoBubble';

const URL = 'https://files.example.org/p.jpg';
const thumbs = () => screen.getByTestId('channel-photo').queryAll((i) => i.type === 'Image');
const ratioShown = (ratio: number) =>
  expect(JSON.stringify(screen.toJSON())).toContain(`"aspectRatio":${ratio}`);

test('the thumb is a photo button; it is square until it loads', async () => {
  await render(<PhotoBubble url={URL} />);
  expect(screen.getByRole('imagebutton', { name: t.studentChannel.kinds.photo })).toBeTruthy();
  ratioShown(1);
});

test('once loaded the thumb takes the photo’s own shape', async () => {
  await render(<PhotoBubble url={URL} />);
  expect(thumbs()).toHaveLength(1);
  const loaded = { nativeEvent: { source: { width: 400, height: 200 } } };
  await Promise.all(thumbs().map((image) => fireEvent(image, 'load', loaded)));
  ratioShown(2);
});

test('a tap opens the photo full size and its close shuts it', async () => {
  await render(<PhotoBubble url={URL} />);
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
  await fireEvent.press(screen.getByTestId('channel-photo'));
  expect(screen.getByTestId('photo-viewer')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});

test('a long press opens the message menu, not the photo', async () => {
  const onLongPress = jest.fn();
  await render(<PhotoBubble url={URL} onLongPress={onLongPress} />);
  await fireEvent(screen.getByTestId('channel-photo'), 'longPress');
  expect(onLongPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});
