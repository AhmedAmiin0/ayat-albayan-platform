import type { RoomEventReport, RoomJoinResult } from '@ab/schedule';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom/ClassroomRoom';
import { fakeClient, tile, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { installRoomEvents } from '@ab/web-kit/classroom/room/livekit/room-events';

// An Android WebView (a link opened in WhatsApp) holds each remote <audio> until a tap plays it.
const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};
const TILES = [tile({ key: 'me', isLocal: true }), tile({ key: 'sohaila', name: 'سهيلة' })];
const refused = () => Object.assign(new Error('play() failed'), { name: 'NotAllowedError' });
const open = (c: FakeClient) => render(<ClassroomRoom join={JOIN} make={() => c} />);

afterEach(() => installRoomEvents(() => Promise.resolve()));

describe('ClassroomRoom while the browser holds the sound back', () => {
  it('shows the strip with its words, and its button plays the sound', async () => {
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    open(c);
    expect(screen.getByText(t.classroom.audioBlocked)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.enableAudio }));
    expect(c.startAudio).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText(t.classroom.audioBlocked)).toBeNull());
  });

  it('a tap or a key anywhere plays it, and stays armed after a refusal', async () => {
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    c.startAudio.mockRejectedValueOnce(refused());
    open(c);
    fireEvent.pointerUp(document.body);
    expect(await screen.findByText(t.classroom.error.audio_failed)).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'a' });
    await waitFor(() => expect(screen.queryByText(t.classroom.error.audio_failed)).toBeNull());
    expect(c.startAudio).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.classroom.audioBlocked)).toBeNull();
  });

  it('a touch press alone (pointerdown) does not try: it carries no user activation', () => {
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    open(c);
    fireEvent.pointerDown(document.body);
    expect(c.startAudio).not.toHaveBeenCalled();
  });

  it('arms again when a new speaker is held back, and never while the sound plays', () => {
    const c = fakeClient({ tiles: TILES });
    open(c);
    fireEvent.pointerUp(document.body);
    expect(c.startAudio).not.toHaveBeenCalled();
    act(() => c.push({ canPlayAudio: false }));
    fireEvent.pointerUp(document.body);
    expect(c.startAudio).toHaveBeenCalledOnce();
  });

  it('a refusal is worded in the strip, beside the mic note, not as a second band', async () => {
    const denied = Object.assign(new Error('denied'), { name: 'NotAllowedError' });
    const c = fakeClient({ tiles: TILES, canPlayAudio: false }, [{ device: 'mic', error: denied }]);
    c.startAudio.mockRejectedValue(refused());
    open(c);
    expect(await screen.findByText(t.classroom.error.mic_denied)).toBeTruthy();
    fireEvent.pointerUp(document.body);
    expect(await screen.findByText(t.classroom.error.audio_failed)).toBeTruthy();
    expect(screen.getAllByText(t.classroom.error.audio_failed)).toHaveLength(1);
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([
      `${t.classroom.error.mic_denied}${t.classroom.deviceHelp.chrome}`,
    ]);
  });

  it('a refused button press is worded as the sound, not as a screen share', async () => {
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    c.startAudio.mockRejectedValue(refused());
    open(c);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.enableAudio }));
    expect(await screen.findByText(t.classroom.error.audio_failed)).toBeTruthy();
    expect(screen.queryByText(t.classroom.error.share_failed)).toBeNull();
  });

  it('the next time the sound is held back starts without the last refusal', async () => {
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    c.startAudio.mockRejectedValueOnce(refused());
    open(c);
    fireEvent.pointerUp(document.body);
    expect(await screen.findByText(t.classroom.error.audio_failed)).toBeTruthy();
    act(() => c.push({ canPlayAudio: true }));
    act(() => c.push({ canPlayAudio: false }));
    expect(screen.getByText(t.classroom.audioBlocked)).toBeTruthy();
    expect(screen.queryByText(t.classroom.error.audio_failed)).toBeNull();
  });

  it('traces blocked, then unblocked however the sound came back', async () => {
    const sent: RoomEventReport[] = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
    const c = fakeClient({ tiles: TILES, canPlayAudio: false });
    open(c);
    act(() => c.push({ canPlayAudio: true }));
    const events = () => sent.map((r) => r.event);
    await waitFor(() => expect(events()).toEqual(['audio_blocked', 'audio_unblocked']));
    expect(c.startAudio).not.toHaveBeenCalled();
  });
});
