import type { JoinRole } from '@ab/schedule';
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

function open(role: JoinRole, opts: { room?: string; recording?: 'on' | 'off' } = {}) {
  const c = fakeClient({ tiles: [tile({ key: 'me', isLocal: true, role })] });
  const join = {
    url: 'wss://lk.test',
    token: 'tok',
    room: opts.room ?? 'lesson-L1',
    role,
    recording: opts.recording ?? 'on',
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
