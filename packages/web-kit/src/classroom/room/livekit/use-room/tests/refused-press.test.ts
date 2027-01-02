import type { RoomJoinResult } from '@ab/schedule';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { fakeClient, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};
const CLOSED: MediaChoice = { mic: false, cam: false };
const refusal = new Error('Permission denied');

/** A first try that waits for its server until the test lets it fail, and the try after it. */
function openRoom(media?: MediaChoice) {
  const first = fakeClient({ status: 'connecting' });
  const second = fakeClient();
  let fail: (error: Error) => void = () => undefined;
  first.connect.mockReturnValue(new Promise((_ok, no) => void (fail = no)));
  const make = vi.fn<() => FakeClient>().mockReturnValueOnce(first).mockReturnValueOnce(second);
  const { result } = renderHook(() => useRoom(JOIN, make, { media }));
  const toggleMic = () => act(async () => result.current.toggleMic());
  const nextStart = async () => {
    await act(async () => fail(new Error('boom')));
    await waitFor(() => expect(second.connect).toHaveBeenCalledOnce());
    return second.connect.mock.calls[0]?.[2];
  };
  return { first, result, toggleMic, nextStart };
}

/** A press the engine answers only when the test says so. */
function slowPress(client: FakeClient) {
  let refuse: () => void = () => undefined;
  client.setMic.mockReturnValueOnce(new Promise((_ok, no) => void (refuse = () => no(refusal))));
  return () => act(async () => refuse());
}

describe('useRoom: a press the engine refused, and the try after it', () => {
  it('forgets a microphone that did not open, and says so', async () => {
    const { first, result, toggleMic, nextStart } = openRoom(CLOSED);
    first.setMic.mockRejectedValueOnce(refusal);
    await toggleMic();
    expect(result.current.troubles).toEqual([{ device: 'mic', kind: 'missing' }]);
    expect(await nextStart()).toEqual(CLOSED);
  });

  it('keeps a microphone closed that did not close', async () => {
    const { first, toggleMic, nextStart } = openRoom();
    act(() => first.push({ micOn: true }));
    first.setMic.mockRejectedValueOnce(refusal);
    await toggleMic();
    expect(await nextStart()).toEqual({ mic: false, cam: true });
  });

  it('keeps one closed while an earlier press was still being refused', async () => {
    const { first, toggleMic, nextStart } = openRoom();
    const refuse = slowPress(first);
    await toggleMic();
    act(() => first.push({ micOn: true }));
    await toggleMic();
    await refuse();
    expect(await nextStart()).toEqual({ mic: false, cam: true });
  });

  it('goes back to the press before the refused one', async () => {
    const { first, toggleMic, nextStart } = openRoom();
    await toggleMic();
    act(() => first.push({ micOn: true }));
    await toggleMic();
    act(() => first.push({ micOn: false }));
    first.setMic.mockRejectedValueOnce(refusal);
    await toggleMic();
    expect(await nextStart()).toEqual({ mic: false, cam: true });
  });

  it('keeps a press the failing try had no time for', async () => {
    const { first, toggleMic, nextStart } = openRoom(CLOSED);
    const drop = slowPress(first);
    await toggleMic();
    act(() => first.push({ status: 'ended' }));
    await drop();
    expect(await nextStart()).toEqual({ mic: true, cam: false });
  });
});
