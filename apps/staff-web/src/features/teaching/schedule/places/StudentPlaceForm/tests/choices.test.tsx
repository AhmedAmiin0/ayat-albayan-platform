import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { guidOf, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { held, PREVIEW } from './place-form-fixture';
import { openForm, pickLayan, radio } from './place-form-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.lessons.place;

afterEach(() => mockApi.reset('write'));

describe('what the form of a booked lesson says (R-SCH-13)', () => {
  it('warns when what is booked leaves too few, and names the files of the lessons picked', async () => {
    openForm(mockApi, 'add');
    await pickLayan();
    const line = (text: string, booked: number) =>
      text.replace('{left}', '7').replace('{booked}', String(booked));
    expect(await screen.findByText(line(words.packageShort, 7))).toBeTruthy();
    expect(screen.getByText(words.sharedLimits)).toBeTruthy();
    expect(screen.queryByText(words.filesSeen)).toBeNull();
    fireEvent.click(radio(t.lessons.scope.rule));
    expect(screen.getByText(line(words.packageLeft, 3))).toBeTruthy();
    expect(screen.getByText(words.filesSeen)).toBeTruthy();
  });

  it("a lesson before the package's first day will not count on it", async () => {
    const early = { ...held, early: true, booked: { one: 0, remaining: 0 } };
    openForm(mockApi, 'add', { preview: { ...PREVIEW, package: early } });
    await pickLayan();
    const [start = ''] = words.packageEarly.split('{date}');
    expect(await screen.findByText(new RegExp(start))).toBeTruthy();
    fireEvent.click(radio(words.free));
    expect(screen.queryByText(new RegExp(start))).toBeNull();
  });

  it('the student whose package the rule carries: the reason stands in for the choice', async () => {
    openForm(mockApi, 'remove', {
      preview: { ...PREVIEW, remaining: null, owner: true, package: null },
    });
    fireEvent.click(radio(/سهيلة/));
    const reason = words.ownerStays.replaceAll('{name}', SUHAILA.name);
    expect(await screen.findByText(reason)).toBeTruthy();
    expect(screen.queryByRole('radio', { name: t.lessons.scope.rule })).toBeNull();
  });

  it('a student on the weekly rule alone may leave, and the row says so', async () => {
    const onRule = { id: guidOf('s-3'), name: 'نور', code: null, counted: true, on_lesson: false };
    openForm(mockApi, 'remove', { students: [onRule], preview: { ...PREVIEW, remaining: 2 } });
    fireEvent.click(await screen.findByRole('radio', { name: new RegExp(words.onRuleOnly) }));
    await screen.findByText(words.removeNotTold);
    mockApi.onWrite(() => ({ lessons: 2, family_told: false }));
    fireEvent.click(screen.getByRole('button', { name: words.removeSubmit }));
    await waitFor(() =>
      expect(mockApi.writes()[0]).toMatchObject({
        body: { studentId: onRule.id, scope: 'remaining', seen: { lessons: 2 } },
      }),
    );
  });

  it('a preview that is refused with a known code says why', async () => {
    openForm(mockApi, 'add', { preview: new ApiError(404, { code: 'lesson_not_found' }) });
    await pickLayan();
    expect((await screen.findByRole('alert')).textContent).toBe(words.error.lesson_not_found);
  });

  it('the choices hold still while it saves', async () => {
    openForm(mockApi, 'add');
    await pickLayan();
    await screen.findByRole('radio', { name: words.counted });
    mockApi.onWrite(() => new Promise(() => undefined));
    fireEvent.click(screen.getByRole('button', { name: words.addSubmit }));
    await waitFor(() => expect(radio(words.free).matches(':disabled')).toBe(true));
    expect(radio(t.lessons.scope.rule).matches(':disabled')).toBe(true);
    expect(screen.getByRole('button', { name: words.pickOther })).toHaveProperty('disabled', true);
  });
});
