import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid, lesson } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import type { RoomLesson } from '@ab/web-kit/portal/lessons/room/room-context.types';
import { useRoomContext } from '@ab/web-kit/portal/lessons/room/use-room-context';

// lesson(): 16:00Z on 27 Oct, its join window 15:50–16:45.
const NOW = new Date('2026-10-27T16:04:00.000Z');
const live = {
  liveSince: '2026-10-27T16:00:00.000Z',
  endedAt: null,
  inRoom: [{ name: 'أبرار', role: 'teacher' as const }],
};

function Probe({ about }: { about: RoomLesson | null }) {
  const context = useRoomContext(about);
  if (!context) return <p>none</p>;
  return (
    <section>
      <h2>{context.title}</h2>
      <p data-testid="subtitle">{context.subtitle}</p>
      <div data-testid="waiting">{context.waiting}</div>
      <div data-testid="presence">{context.presence}</div>
    </section>
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe('useRoomContext: the room header from the card that opened it', () => {
  it('no card: no context', () => {
    renderPortal(<Probe about={null} />);
    expect(screen.getByText('none')).toBeTruthy();
  });

  it('names the student and the teacher, with the lesson time on the family clock', () => {
    renderPortal(<Probe about={{ lesson: lesson(), student: kid() }} />);
    const title = t.roomFlow.title.replace('{student}', 'سلمى').replace('{teacher}', 'أبرار');
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByTestId('subtitle').textContent).not.toBe('');
  });

  it('while waiting, the countdown ticks as a timer', () => {
    renderPortal(<Probe about={{ lesson: lesson(), student: kid() }} />);
    expect(screen.getByTestId('waiting').querySelector('[role="timer"]')).toBeTruthy();
  });

  it('a live room shows who is inside', () => {
    renderPortal(<Probe about={{ lesson: lesson({ room: live }), student: kid() }} />);
    expect(screen.getByTestId('presence').textContent).toContain(t.portal.app.live.teacherIn);
  });

  it('an empty room shows no presence', () => {
    renderPortal(<Probe about={{ lesson: lesson({ room: null }), student: kid() }} />);
    expect(screen.getByTestId('presence').textContent).toBe('');
  });
});
