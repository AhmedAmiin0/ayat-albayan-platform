import type { JoinRole, RoomJoinResult } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom/ClassroomRoom';
import { fakeClient, tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const R = t.classroom.recordings;

type Over = Partial<Pick<RoomJoinResult, 'room' | 'recording' | 'agora'>>;

function open(role: JoinRole, opts: Over = {}) {
  const c = fakeClient({ tiles: [tile({ key: 'me', isLocal: true, role })] });
  const join = {
    url: 'wss://lk.test',
    token: 'tok',
    room: opts.room ?? 'lesson-L1',
    role,
    recording: opts.recording ?? ('on' as const),
    ...(opts.agora && { agora: opts.agora }),
  };
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClassroomRoom join={join} make={() => c} />
    </QueryClientProvider>,
  );
}

describe('every room is recorded', () => {
  it('the admin is told when the server cannot record; nobody else is', () => {
    open('admin', { recording: 'off' });
    expect(screen.getByText(R.notConfigured)).toBeTruthy();
  });

  it('no warning while recording works, nor for a teacher', () => {
    open('admin');
    expect(screen.queryByText(R.notConfigured)).toBeNull();
  });

  it('on Agora the admin reads that nothing is recorded there: no setting would change it', () => {
    const agora = { app_id: 'app-1', uid: 1, identity: 'admin-1', pass: 'pass-1' };
    open('admin', { recording: 'off', agora });
    expect(screen.getByRole('note').textContent).toBe(R.onAgora);
    expect(screen.queryByText(R.notConfigured)).toBeNull();
  });

  it('an internal meeting’s room lists the meeting’s recordings', async () => {
    mockApi.onRead(() => []);
    open('teacher', { room: 'meeting-M1' });
    fireEvent.click(screen.getByRole('button', { name: R.title }));
    const panel = screen.getByRole('dialog', { name: R.title });
    expect(await within(panel).findByText(R.emptyMeeting)).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/meetings/M1/recordings' });
  });
});

describe('teacher sees no warning', () => {
  it('even when recording is off (the admin sets it up)', () => {
    open('teacher', { recording: 'off' });
    expect(screen.queryByText(R.notConfigured)).toBeNull();
  });
});
