import type { RoomJoinResult } from '@ab/schedule';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const JOIN: RoomJoinResult = { url: '', token: 'tok', room: 'lesson-1', role: 'teacher' };
const A_WHILE_MS = 10 * 60_000;
let later = 0;

describe('a room that moved to another engine', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    later += A_WHILE_MS;
    vi.setSystemTime(vi.getRealSystemTime() + later);
  });
  afterEach(() => void vi.useRealTimers());

  it('joins again by itself, saying that the lesson moves and that the page must stay open', () => {
    const c = fakeClient();
    const onRejoin = vi.fn();
    render(<ClassroomRoom join={JOIN} make={() => c} onRejoin={onRejoin} />);
    act(() => c.push({ status: 'moved' }));
    expect(onRejoin).toHaveBeenCalledOnce();
    const { title, body } = t.roomFlow.moving;
    expect(screen.getByRole('status').textContent).toBe(`${title}${body}`);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(t.classroom.ended)).toBeNull();
  });

  it('uses the page’s own way when leaving and moving are not the same to it', () => {
    const c = fakeClient();
    const [onRejoin, onMoved] = [vi.fn(), vi.fn()];
    render(<ClassroomRoom join={JOIN} make={() => c} onRejoin={onRejoin} onMoved={onMoved} />);
    act(() => c.push({ status: 'moved' }));
    expect(onMoved).toHaveBeenCalledOnce();
    expect(onRejoin).not.toHaveBeenCalled();
  });

  it('offers «join again» when that room moves too within a minute', () => {
    const [first, second] = [fakeClient(), fakeClient()];
    const onRejoin = vi.fn();
    const { unmount } = render(
      <ClassroomRoom join={JOIN} make={() => first} onRejoin={onRejoin} />,
    );
    act(() => first.push({ status: 'moved' }));
    unmount();
    render(<ClassroomRoom join={JOIN} make={() => second} onRejoin={onRejoin} />);
    act(() => second.push({ status: 'moved' }));
    expect(onRejoin).toHaveBeenCalledOnce();
    expect(screen.getByText(t.roomFlow.moved.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.rejoin }));
    expect(onRejoin).toHaveBeenCalledTimes(2);
  });

  it('says why when the family’s new join was refused', () => {
    const c = fakeClient();
    const room = (note: string | null) => (
      <ClassroomRoom
        join={JOIN}
        make={() => c}
        onRejoin={vi.fn()}
        rejoin={{ busy: false, note, endedForAll: false }}
      />
    );
    const { rerender } = render(room(null));
    act(() => c.push({ status: 'moved' }));
    rerender(room(t.classroom.error.too_many_requests));
    expect(screen.getByText(t.classroom.error.too_many_requests)).toBeTruthy();
  });
});
