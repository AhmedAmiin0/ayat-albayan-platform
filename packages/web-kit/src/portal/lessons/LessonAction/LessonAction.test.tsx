import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonAction } from './LessonAction';
import { lesson } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const warm = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/classroom/room/engine/room-engine', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: warm,
}));

const NOW_OPEN = new Date('2026-10-27T15:55:00.000Z');
const onJoined = vi.fn();
const show = (over: Parameters<typeof lesson>[0], now = NOW_OPEN) =>
  renderPortal(
    <LessonAction
      lesson={lesson(over)}
      studentId="s1"
      tz="Africa/Cairo"
      now={now}
      onJoined={onJoined}
    />,
  );

describe('LessonAction «ادخل الحلقة»', () => {
  afterEach(() => {
    mockApi.reset('write');
    onJoined.mockReset();
  });

  it('a classroom lesson inside the window asks the API to admit the student and hands the room on', async () => {
    const room = { url: 'wss://lk.example.org', token: 'tok', room: 'lesson-l1', role: 'guest' };
    mockApi.onWrite(() => room);
    show({});
    fireEvent.click(screen.getByRole('button', { name: t.portal.join }));
    await vi.waitFor(() => expect(onJoined).toHaveBeenCalledWith(room));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/portal/students/s1/lessons/l1/join',
      body: undefined,
    });
  });

  it('fetches the call SDK with the press, while the API admits the student', () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    show({});
    expect(warm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t.portal.join }));
    expect(warm).toHaveBeenCalledOnce();
  });

  it('our classroom claims no recording before the join: the room says so only while one runs', () => {
    show({});
    expect(screen.getByRole('button', { name: t.portal.join })).toBeTruthy();
    expect(screen.queryByText(t.classroom.recordedNotice)).toBeNull();
  });

  it('an external lesson (not our recorder) has no recording notice', () => {
    show({ way_in: 'external', meeting_url: 'https://meet.example.org/abc' });
    expect(screen.queryByText(t.classroom.recordedNotice)).toBeNull();
  });

  it('a cancelled lesson says so; a finished one says the time is over, before anything else', () => {
    show({ status: 'cancelled_by_teacher', way_in: 'none' });
    expect(screen.getByText(t.portal.cancelled)).toBeTruthy();
  });

  it('a completed lesson inside the window is over, not «the link will come»', () => {
    show({ status: 'completed', way_in: 'none' });
    expect(screen.getByText(t.portal.closed)).toBeTruthy();
  });

  it('before the window: no button, the opening time on the family clock', () => {
    show({}, new Date('2026-10-27T15:00:00.000Z'));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(t.portal.opensAt.replace('{time}', '6:50 م'))).toBeTruthy();
  });

  it('before the window on a card that counts down to it: no second «يُتاح الدخول…» line', () => {
    const early = new Date('2026-10-27T15:00:00.000Z');
    const { container } = renderPortal(
      <LessonAction
        lesson={lesson({})}
        studentId="s1"
        tz="Africa/Cairo"
        now={early}
        onJoined={onJoined}
        counted
      />,
    );
    expect(container.textContent).toBe('');
  });

  it('a counting card still says why there is no button once the window is over', () => {
    const late = new Date('2026-10-27T17:00:00.000Z');
    renderPortal(
      <LessonAction
        lesson={lesson({})}
        studentId="s1"
        tz="Africa/Cairo"
        now={late}
        onJoined={onJoined}
        counted
      />,
    );
    expect(screen.getByText(t.portal.closed)).toBeTruthy();
  });

  it('after the window: «انتهى وقت الدخول»', () => {
    show({}, new Date('2026-10-27T17:00:00.000Z'));
    expect(screen.getByText(t.portal.closed)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('an external lesson opens its own link in a new tab, only when the API sent it', () => {
    show({ way_in: 'external', meeting_url: 'https://meet.example.org/abc' });
    const link = screen.getByRole('link', { name: t.portal.join });
    expect([
      link.getAttribute('href'),
      link.getAttribute('target'),
      link.getAttribute('rel'),
    ]).toEqual(['https://meet.example.org/abc', '_blank', 'noopener noreferrer']);
  });

  it('no way in known yet, or no link yet: says the link will come', () => {
    show({ way_in: 'none' });
    expect(screen.getByText(t.portal.noWayIn)).toBeTruthy();
  });

  it('a refused join shows the classroom’s own message', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    show({});
    fireEvent.click(screen.getByRole('button', { name: t.portal.join }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
