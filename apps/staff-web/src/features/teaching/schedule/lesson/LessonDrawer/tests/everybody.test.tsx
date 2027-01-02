import type { LessonView } from '@ab/schedule';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  drawerClient,
  JOUD,
  lesson,
  SUHAILA,
} from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const held = vi.hoisted(() => ({ list: ['booking.write'] }));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: held.list, can: (p: string) => held.list.includes(p) }),
}));

const words = t.lessons.everybody;
const NAMES = `${SUHAILA.name}${t.common.listSeparator}${JOUD.name}`;
const TWO = lesson({ students: [SUHAILA, JOUD] });

function openForm(shown: LessonView, button: string) {
  mockApi.onRead(() => ({ teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] }));
  render(
    <QueryClientProvider client={drawerClient()}>
      <LessonDrawer lesson={shown} onClose={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: button }));
}

describe('cancelling or moving a lesson of several students says whom it concerns', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-01T00:00:00.000Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
    held.list = ['booking.write'];
  });

  it.each([
    ['cancel', t.lessons.cancelSubmit],
    ['move', t.lessons.rescheduleSubmit],
  ] as const)('%s: all of them by name, and the button that takes one off', (kind, button) => {
    openForm(TWO, button);
    expect(screen.getByText(words[kind].replace('{names}', NAMES))).toBeTruthy();
    expect(screen.getByText(words.button)).toBeTruthy();
  });

  it('without that button: the office takes one off', () => {
    held.list = [];
    openForm(TWO, t.lessons.cancelSubmit);
    expect(screen.getByText(words.office)).toBeTruthy();
    expect(screen.queryByText(words.button)).toBeNull();
  });

  it('a lesson nobody is taken off any more: only whom it concerns', () => {
    openForm({ ...TWO, makeup: true }, t.lessons.cancelSubmit);
    expect(screen.getByText(words.cancel.replace('{names}', NAMES))).toBeTruthy();
    expect(screen.queryByText(words.button)).toBeNull();
    expect(screen.queryByText(words.office)).toBeNull();
  });

  it('one student: nothing of it', () => {
    openForm(lesson(), t.lessons.cancelSubmit);
    expect(screen.queryByText(words.button)).toBeNull();
    expect(screen.queryByText(words.cancel.replace('{names}', SUHAILA.name))).toBeNull();
  });
});
