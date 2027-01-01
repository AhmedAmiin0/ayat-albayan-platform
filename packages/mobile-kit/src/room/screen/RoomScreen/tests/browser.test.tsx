import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { CREDS, fakePlatform, LESSON, withInsets } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { RoomScreen } from '../RoomScreen';
import type { BackSource, BeforeRemove } from '../../use-leave-guard';

const R = t.mobileRoom;
const press = async (label: string) =>
  fireEvent.press(await screen.findByRole('button', { name: label }));

test('«فتح في المتصفح» from the people panel leaves the room screen, never held by its guard', async () => {
  let beforeRemove: ((e: BeforeRemove) => void) | null = null;
  const backSource: BackSource = (fn) => {
    beforeRemove = fn;
    return () => void (beforeRemove = null);
  };
  const preventDefault = jest.fn();
  // router.back() runs the navigator's beforeRemove synchronously, before any render.
  const onExit = jest.fn(() =>
    beforeRemove?.({ preventDefault, data: { action: { type: 'GO_BACK' } } }),
  );
  const onBrowser = jest.fn();
  const p = fakePlatform();
  await render(
    withInsets(
      <RoomScreen
        platform={p}
        target={LESSON}
        onExit={onExit}
        fetchJoin={jest.fn(async () => CREDS)}
        backSource={backSource}
        onBrowser={onBrowser}
      />,
    ),
  );
  await press(R.preview.join);
  await act(async () => p.client.push({ status: 'connected', micOn: true }));
  await press(R.count.replace('{n}', '0'));
  await press(R.openInBrowser);
  expect(onExit).toHaveBeenCalled();
  expect(preventDefault).not.toHaveBeenCalled();
  expect(onBrowser).toHaveBeenCalled();
  expect(screen.queryByTestId('room-leave')).toBeNull();
});
