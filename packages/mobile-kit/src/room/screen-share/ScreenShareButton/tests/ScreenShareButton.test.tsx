import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { OwnShare } from '../../screen-share.types';
import { ScreenShareButton } from '../ScreenShareButton';

const P = t.classroom.phoneShare;

const own = (over: Partial<OwnShare> = {}): OwnShare => ({
  offer: 'share',
  family: false,
  failed: false,
  notice: null,
  start: jest.fn(),
  stop: jest.fn(),
  request: jest.fn(),
  dismiss: jest.fn(),
  ...over,
});

test('nothing where the phone may not share (iOS, the switch off, a guardian not granted)', async () => {
  await render(<ScreenShareButton own={own({ offer: null })} />);
  expect(screen.queryByRole('button')).toBeNull();
});

test('a leader opens the sheet, reads what the room will see, then starts', async () => {
  const mine = own();
  await render(<ScreenShareButton own={mine} />);
  await fireEvent.press(screen.getByRole('button', { name: P.share }));
  expect(screen.getByText(P.hint)).toBeTruthy();
  expect(mine.start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: P.start }));
  expect(mine.start).toHaveBeenCalledTimes(1);
});

test('the family app’s sheet says its own pages show black in the share', async () => {
  await render(<ScreenShareButton own={own({ family: true })} />);
  await fireEvent.press(screen.getByRole('button', { name: P.share }));
  expect(screen.getByText(P.hintFamily)).toBeTruthy();
});

test('while sharing: the line says so and the one button stops it', async () => {
  const mine = own({ offer: 'stop' });
  await render(<ScreenShareButton own={mine} />);
  expect(screen.getByText(P.sharing)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.stop }));
  expect(mine.stop).toHaveBeenCalledTimes(1);
});

test('a guest asks once, then waits on a disabled button', async () => {
  const mine = own({ offer: 'request' });
  const view = await render(<ScreenShareButton own={mine} />);
  await fireEvent.press(screen.getByRole('button', { name: P.request }));
  expect(mine.request).toHaveBeenCalledTimes(1);
  await view.rerender(<ScreenShareButton own={own({ offer: 'pending' })} />);
  expect(screen.getByText(P.waiting)).toBeTruthy();
  expect(screen.getByRole('button', { name: P.pending }).props.accessibilityState).toMatchObject({
    disabled: true,
  });
});

test('the teacher’s answer shows until closed; a refused start says so', async () => {
  const mine = own({ offer: 'request', notice: P.denied, failed: true });
  await render(<ScreenShareButton own={mine} />);
  expect(screen.getByText(P.denied)).toBeTruthy();
  expect(screen.getByText(P.failed)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.closeNotice }));
  expect(mine.dismiss).toHaveBeenCalledTimes(1);
});
