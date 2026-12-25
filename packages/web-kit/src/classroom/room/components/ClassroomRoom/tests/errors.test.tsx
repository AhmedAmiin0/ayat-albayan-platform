import type { RoomJoinResult } from '@ab/schedule';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@ab/web-kit/lib/http/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom/ClassroomRoom';
import { fakeClient, tile, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import {
  endedThenRefused,
  leavable,
  likeLivekit,
  stalled,
} from '@ab/web-kit/classroom/room/livekit/use-room/tests/join-clients.fixture';

const JOIN: RoomJoinResult = { url: 'wss://lk.test', token: 'tok', room: 'lesson-1', role: 'teacher' };
const named = (name: string) => Object.assign(new Error(name), { name });

describe('ClassroomRoom errors', () => {
  it('a denied mic and a missing camera are worded, and the call goes on', async () => {
    const c = fakeClient({ tiles: [tile({ key: 'me', isLocal: true })] }, [
      { device: 'mic', error: named('NotAllowedError') },
      { device: 'cam', error: named('NotFoundError') },
    ]);
    render(<ClassroomRoom join={JOIN} make={() => c} />);
    expect(await screen.findByText(t.classroom.error.mic_denied)).toBeTruthy();
    expect(screen.getByText(t.classroom.error.device_missing)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.classroom.leave })).toBeTruthy();
  });

  it('a failed screen share says so', async () => {
    const c = fakeClient({ tiles: [tile({ key: 'me', isLocal: true })] });
    c.setShare.mockRejectedValue(named('NotAllowedError'));
    render(<ClassroomRoom join={JOIN} make={() => c} />);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.shareOn }));
    expect(await screen.findByText(t.classroom.error.share_failed)).toBeTruthy();
  });

  it('a refused screen share gives the api’s reason', async () => {
    const c = fakeClient({ tiles: [tile({ key: 'me', isLocal: true })] });
    c.setShare.mockRejectedValue(new ApiError(403, { code: 'share_not_allowed' }));
    render(<ClassroomRoom join={JOIN} make={() => c} />);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.shareOn }));
    expect(await screen.findByText(t.classroom.error.share_not_allowed)).toBeTruthy();
  });

  it('a connect failure, after its automatic retry, closes the room with a retry', async () => {
    const c = fakeClient();
    c.connect.mockRejectedValue(new Error('boom'));
    let again = 0;
    render(<ClassroomRoom join={JOIN} make={() => c} onRejoin={() => again++} />);
    expect(await screen.findByText(t.classroom.error.connect_failed)).toBeTruthy();
    expect(c.connect).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.rejoin }));
    expect(again).toBe(1);
  });

  it('a first join that fails reconnects by itself on a new client, and the room opens', async () => {
    const first = fakeClient({ status: 'connecting' });
    first.connect.mockRejectedValue(new Error('boom'));
    const second = fakeClient({ tiles: [tile({ key: 'me', isLocal: true })] });
    const make = vi.fn<() => FakeClient>().mockReturnValueOnce(first).mockReturnValueOnce(second);
    const onRejoin = vi.fn();
    render(<ClassroomRoom join={JOIN} make={make} onRejoin={onRejoin} />);
    await waitFor(() => expect(second.connect).toHaveBeenCalledWith('wss://lk.test', 'tok'));
    expect(screen.getByRole('button', { name: t.classroom.leave })).toBeTruthy();
    expect(screen.queryByText(t.classroom.error.connect_failed)).toBeNull();
    expect(onRejoin).not.toHaveBeenCalled();
  });

  it('keeps the room connecting, not the ended screen, while that retry joins', async () => {
    const make = vi.fn<() => FakeClient>();
    make.mockReturnValueOnce(endedThenRefused()).mockReturnValueOnce(likeLivekit(stalled()));
    render(<ClassroomRoom join={JOIN} make={make} onRejoin={vi.fn()} />);
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(t.classroom.ended)).toBeNull();
    expect(screen.getByRole('button', { name: t.classroom.leave })).toBeTruthy();
  });

  it('a leave while it still connects shows the left screen and joins nothing more', async () => {
    const make = vi.fn<() => FakeClient>().mockReturnValueOnce(leavable());
    render(<ClassroomRoom join={JOIN} make={make} onRejoin={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.leave }));
    expect(await screen.findByText(t.classroom.ended)).toBeTruthy();
    expect(screen.queryByText(t.classroom.error.connect_failed)).toBeNull();
    expect(make).toHaveBeenCalledOnce();
  });
});
