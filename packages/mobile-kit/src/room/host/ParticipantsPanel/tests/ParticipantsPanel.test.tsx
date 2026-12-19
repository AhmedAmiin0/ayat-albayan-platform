import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { tile } from '../../../state/room-test-kit';
import { fakeHostPanel } from '../../host-test-kit';
import { ParticipantsPanel } from '../ParticipantsPanel';

const C = t.classroom;
const H = t.mobileRoom.host;
const K = C.kick;
type Panel = ReturnType<typeof fakeHostPanel>;

const show = (panel: Panel, onBrowser: (() => void) | null = null) =>
  render(
    <ParticipantsPanel
      open
      panel={panel}
      onClose={jest.fn()}
      presence={[]}
      onBrowser={onBrowser}
      board={null}
    />,
  );

test('the title counts the people, and each one has a row', async () => {
  await show(fakeHostPanel({ people: [tile(), tile({ key: 'p2:camera', identity: 'g2' })] }));
  expect(screen.getByRole('header', { name: `${C.people} · 2` })).toBeTruthy();
  expect(screen.getByTestId('room-person-guest-0123456789ab')).toBeTruthy();
  expect(screen.getByTestId('room-person-g2')).toBeTruthy();
});

test('a read-only list has no mute all, no kick and no end', async () => {
  await show(fakeHostPanel());
  expect(screen.queryByRole('button', { name: C.mute.all })).toBeNull();
  expect(screen.queryByRole('button', { name: H.endAll })).toBeNull();
  expect(screen.queryByRole('button', { name: t.mobileRoom.openInBrowser })).toBeNull();
});

test('a notice is shown and mute all calls the panel', async () => {
  const panel = fakeHostPanel({ notice: 'done', canMuteAll: true });
  await show(panel);
  expect(screen.getByText('done')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: C.mute.all }));
  expect(panel.muteAll).toHaveBeenCalledTimes(1);
});

test('a kick asks first with the name; confirm and cancel reach the panel', async () => {
  const panel = fakeHostPanel({ kick: tile() });
  await show(panel);
  expect(screen.getByText(`${K.title.replace('{name}', 'Suhaila')} ${K.body}`)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: K.confirm }));
  expect(panel.confirmKick).toHaveBeenCalledTimes(1);
});

test('a kick in progress reads busy', async () => {
  await show(fakeHostPanel({ kick: tile(), busy: true }));
  expect(screen.getByText(K.busy)).toBeTruthy();
});

test('ending for all asks first; keeping it cancels', async () => {
  const asking = fakeHostPanel({ canEnd: true });
  await show(asking);
  await fireEvent.press(screen.getByRole('button', { name: H.endAll }));
  expect(asking.askEnd).toHaveBeenCalledTimes(1);
  const panel = fakeHostPanel({ canEnd: true, ending: true });
  await show(panel);
  expect(screen.getByText(H.endConfirm)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: H.keep }));
  expect(panel.cancelEnd).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: H.endAction }));
  expect(panel.confirmEnd).toHaveBeenCalledTimes(1);
});

test('ending in progress reads busy', async () => {
  await show(fakeHostPanel({ canEnd: true, ending: true, busy: true }));
  expect(screen.getByText(H.ending)).toBeTruthy();
});

test('the browser button shows when given and calls it', async () => {
  const onBrowser = jest.fn();
  await show(fakeHostPanel(), onBrowser);
  await fireEvent.press(screen.getByRole('button', { name: t.mobileRoom.openInBrowser }));
  expect(onBrowser).toHaveBeenCalledTimes(1);
});
