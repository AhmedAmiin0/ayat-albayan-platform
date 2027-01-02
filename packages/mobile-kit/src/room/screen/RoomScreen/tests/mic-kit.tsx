import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Linking, Platform, type AppStateStatus } from 'react-native';
import type { RoomTarget } from '@ab/schedule';
import { CREDS, LESSON, withInsets, type FakePlatform } from '../../../state/room-test-kit';
import type { JoinTurns, MicTurn } from '../../../model/mic';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { RoomScreen } from '../RoomScreen';

// Test-only: the room screen on an Android phone (iOS refuses only once a device is used) that
// refuses the microphone, and its returns to the app.

export const NO: CamMicAnswer = { mic: 'denied', cam: 'denied' };
export const BLOCKED: CamMicAnswer = { mic: 'blocked', cam: 'granted' };
export const ALL: CamMicAnswer = { mic: 'granted', cam: 'granted' };

/** The room opened, and the microphone went like this. */
export const micWent = (mic: MicTurn): JoinTurns => ({ mic, cam: 'done' });

const listeners: ((s: AppStateStatus) => void)[] = [];

export function watchPhone() {
  jest.restoreAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  listeners.length = 0;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, fn) => {
    listeners.push(fn);
    return { remove: jest.fn() };
  });
  jest.spyOn(Linking, 'openSettings').mockResolvedValue();
}

export const backInApp = () => listeners.forEach((l) => l('active'));
/** Out of the app, also under the phone's own question. */
export const outOfApp = () => listeners.forEach((l) => l('background'));
/** The effects a push starts run before the test goes on. */
export const settled = (change: () => void) =>
  act(() => {
    change();
    return Promise.resolve();
  });
export const comeBack = () => settled(backInApp);
/** The settings button pressed in the notice, then the way back. */
export async function visitSettings() {
  await press(t.mobileRoom.permission.openSettings);
  await comeBack();
}

interface Entry {
  target?: RoomTarget;
  direct?: boolean;
  rememberChoice?: boolean;
}

export const mount = (p: FakePlatform, entry: Entry = {}) =>
  render(
    withInsets(
      <RoomScreen
        platform={p}
        target={LESSON}
        onExit={jest.fn()}
        fetchJoin={jest.fn(() => Promise.resolve(CREDS))}
        {...entry}
      />,
    ),
  );

/** The preview's camera button, on or off as the person sees it. */
export const camShown = (on: boolean) =>
  screen.getByRole('button', { name: t.mobileRoom.controls.camera, selected: on });

export const press = async (label: string) =>
  fireEvent.press(await screen.findByRole('button', { name: label }));

/** The permission step answered with the phone's own dialog. */
export async function allow(p: FakePlatform, entry: Entry = {}) {
  await mount(p, entry);
  await press(t.mobileRoom.permission.allow);
}

export const connected = (p: FakePlatform, micOn: boolean) =>
  settled(() => p.client.push({ status: 'connected', micOn, camOn: false }));

export async function join(p: FakePlatform, micOn: boolean) {
  await press(t.mobileRoom.preview.join);
  await connected(p, micOn);
}
