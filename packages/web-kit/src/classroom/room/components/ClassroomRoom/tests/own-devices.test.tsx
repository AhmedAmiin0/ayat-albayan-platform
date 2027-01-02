import type { RoomJoinResult } from '@ab/schedule';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom/ClassroomRoom';
import type { MediaFailure, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import { fakeClient, tile } from '@ab/web-kit/classroom/room/livekit/fake-client';

const JOIN: RoomJoinResult = { url: 'wss://lk', token: 't', room: 'lesson-1', role: 'teacher' };
const C = t.classroom;
const QUESTION = C.deviceHelp.question;
const SWITCH = t.mobileRoom.controls.switchCamera;
const held = new DOMException('held', 'NotReadableError');
const ME = tile({ key: 'me', isLocal: true, hasVideo: true });
const button = (name: string) => screen.queryByRole('button', { name });

async function open(snap: Partial<RoomSnapshot> = {}, failures: MediaFailure[] = []) {
  const client = fakeClient({ tiles: [ME], ...snap }, failures);
  const make = () => client;
  const inApp = { closed: false, onClose: vi.fn() };
  render(<ClassroomRoom join={JOIN} make={make} inApp={inApp} />);
  await act(async () => undefined);
  return client;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the room: a camera in trouble', () => {
  it('held by another app: its own words and a press that opens it', async () => {
    const client = await open({}, [{ device: 'cam', error: held }]);
    expect(screen.getByRole('alert').textContent).toBe(C.error.cam_busy);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: C.retry })));
    expect(client.setCamera).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('refused inside WhatsApp: one notice with one way to Chrome, and the room’s own one after it', async () => {
    const ua = 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/143.0.0.0 Mobile WhatsApp/2.26';
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
    const denied = new DOMException('no', 'NotAllowedError');
    await open({}, [{ device: 'cam', error: denied }]);
    const toChrome = () => screen.getAllByRole('button', { name: C.inApp.openChrome });
    expect(toChrome()).toHaveLength(1);
    expect(screen.getByText(C.deviceHelp.inApp)).toBeTruthy();
    expect(screen.queryByText(C.inApp.body)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(toChrome()).toHaveLength(1);
    expect(screen.getByText(C.inApp.body)).toBeTruthy();
  });

  it('stopped on this device: says so, and never that the teacher did it', async () => {
    const client = await open({ camOn: true });
    act(() => client.push({ camOn: false }));
    act(() => client.lose({ device: 'cam', error: held }));
    expect(screen.getByRole('alert').textContent).toBe(C.error.cam_lost);
    expect(screen.queryByText(C.mute.camByStaff)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('the room: a device the staff closed', () => {
  it('says who did it over the stage, with the press that opens it again', async () => {
    const client = await open({ camOn: false });
    act(() => client.moderate({ source: 'camera' }));
    const notice = screen.getByRole('alert');
    expect(notice.textContent).toContain(C.mute.camByStaff);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('alert')).toBe(notice);
    await act(async () => {
      fireEvent.click(within(notice).getByRole('button', { name: C.camOn }));
    });
    expect(client.setCamera).toHaveBeenCalledWith(true);
    expect(screen.queryByText(C.mute.camByStaff)).toBeNull();
  });

  it('can be put away, and the microphone’s stays beside it', async () => {
    const client = await open();
    act(() => client.moderate({ source: 'camera' }));
    act(() => client.moderate({ source: 'microphone' }));
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    const [mic] = screen.getAllByRole('alert');
    expect(mic?.textContent).toContain(C.mute.byStaff);
    const close = screen.getAllByRole('button', { name: t.common.close }).at(-1);
    if (close) fireEvent.click(close);
    expect(screen.queryByText(C.mute.camByStaff)).toBeNull();
    expect(screen.getByText(C.mute.byStaff)).toBeTruthy();
  });
});

describe('the room: the browser’s question', () => {
  it('is pointed at after a few seconds without an answer, and no longer once it is given', async () => {
    const client = await open({ opening: true });
    act(() => void vi.advanceTimersByTime(4000));
    expect(screen.queryByText(QUESTION)).toBeNull();
    act(() => void vi.advanceTimersByTime(2000));
    expect(screen.getByText(QUESTION).role).toBe('status');
    act(() => client.push({ opening: false }));
    expect(screen.queryByText(QUESTION)).toBeNull();
  });
});

describe('the room: «بدّل الكاميرا»', () => {
  it('turns the camera from one’s own picture, and leaves the bar its one row', async () => {
    const client = await open({ camOn: true, camTurn: 'ready' });
    const mine = screen.getByRole('listitem', { name: `me (${C.you})` });
    fireEvent.click(within(mine).getByRole('button', { name: SWITCH }));
    expect(client.turnCamera).toHaveBeenCalledOnce();
    const bar = screen.getByRole('toolbar', { name: C.controls });
    expect(within(bar).queryByRole('button', { name: SWITCH })).toBeNull();
  });

  it('is there only with two cameras and while the camera is on', async () => {
    const client = await open({ camOn: true, camTurn: 'none' });
    expect(button(SWITCH)).toBeNull();
    act(() => client.push({ camTurn: 'ready' }));
    expect(button(SWITCH)).toBeTruthy();
    act(() => client.push({ camOn: false, tiles: [{ ...ME, hasVideo: false }] }));
    expect(button(SWITCH)).toBeNull();
  });

  it('is busy while the camera turns', async () => {
    await open({ camOn: true, camTurn: 'busy' });
    expect(button(SWITCH)?.getAttribute('aria-busy')).toBe('true');
  });
});
