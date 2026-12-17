import type { RoomJoinResult } from '@ab/schedule';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid, lesson } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { RoomOverlay } from './RoomOverlay';

vi.mock('@ab/web-kit/classroom/room/components/ClassroomRoom/ClassroomRoom', () => ({
  ClassroomRoom: ({ books }: { books?: { enabled: boolean; lessonId?: string } }) => (
    <p data-testid="books">{JSON.stringify(books)}</p>
  ),
}));

const join = { token: 'tok', room: 'r' } as RoomJoinResult;

describe('RoomOverlay', () => {
  it('is a named modal dialog over the page, holding the room', () => {
    renderPortal(<RoomOverlay join={join} onRejoin={() => undefined} />);
    const dialog = screen.getByRole('dialog', { name: t.portal.roomTitle });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(screen.getByTestId('books'))).toBe(true);
  });

  it('hands the room the books switch (off by default) and the lesson its pages come from', () => {
    const about = { lesson: lesson(), student: kid() };
    renderPortal(<RoomOverlay join={join} onRejoin={() => undefined} about={about} />);
    const books = { enabled: false, lessonId: about.lesson.id };
    expect(screen.getByTestId('books').textContent).toBe(JSON.stringify(books));
  });
});
