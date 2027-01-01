import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import type { PortalLesson } from '@ab/shared';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { kid, lesson } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { NextLessonDetails } from './NextLessonDetails';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NOW = new Date('2026-10-27T15:55:00.000Z');
const OWN = { counts: false, group: false, request: null };
const RING = new RegExp(t.lessonCall.button.toTeacher);
const ringReads = () => mockApi.reads().filter((r) => r.path.endsWith('/ring'));
const draw = (over: Partial<PortalLesson>, open = true) => {
  mockApi.answer('GET', '/portal/students/s1/lessons/l1/ring', aLessonCallState().build());
  renderAt(<NextLessonDetails lesson={lesson(over)} student={kid()} now={NOW} open={open} />);
};

describe('the ring on the family lesson card (docs/79 §3)', () => {
  afterEach(() => mockApi.reset());

  it("the family's own lesson in our classroom, window open: «رنّ على المعلم»", async () => {
    draw({ family: OWN });
    expect(await screen.findByRole('button', { name: RING })).toBeTruthy();
  });

  it('a group lesson the family is on: the ring too', async () => {
    draw({ family: { ...OWN, group: true } });
    expect(await screen.findByRole('button', { name: RING })).toBeTruthy();
  });

  it.each([
    ['an older API without the family part', {}, true],
    ["the teacher's own link", { family: OWN, way_in: 'external' as const }, true],
    ['the window not open yet', { family: OWN }, false],
  ])('no ring and no ring read: %s', async (_name, over, open) => {
    draw(over, open);
    await screen.findByText(/أبرار/);
    expect(screen.queryByRole('button', { name: RING })).toBeNull();
    expect(ringReads()).toEqual([]);
  });
});

describe('the answers on the home lesson card', () => {
  afterEach(() => mockApi.reset());

  const show = (answers: boolean) =>
    renderAt(
      <NextLessonDetails
        lesson={lesson({ family: OWN, status: 'scheduled' })}
        student={kid()}
        now={NOW}
        open={false}
        answers={answers}
      />,
    );

  it('a guardian answers the very next lesson right here: «سأحضر» and «أعتذر»', async () => {
    show(true);
    expect(await screen.findByRole('button', { name: t.portal.actions.confirm })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.portal.actions.decline })).toBeTruthy();
  });

  it('a viewer who only reads the lesson gets no answer buttons', async () => {
    show(false);
    await screen.findByText(/أبرار/);
    expect(screen.queryByRole('button', { name: t.portal.actions.confirm })).toBeNull();
  });
});
