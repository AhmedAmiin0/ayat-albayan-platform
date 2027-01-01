import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  ADAM,
  HUDA,
  OMAR,
  TWO,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { choose, openLeave, pressedIn, rowOf, saveButton } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useBlocker: () => ({ status: 'idle' }),
}));

const S = t.hr.standIn;
const W = S.web;
const REGULAR = {
  ...{ ...HUDA, avatar_url: null, is_regular: true },
  ...{ taught_before: true, has_login: true },
};
const CITY = t.tz['Asia/Riyadh'];
const buttonsIn = (row: HTMLElement) =>
  within(row)
    .getAllByRole('button')
    .map((button) => button.textContent);

beforeEach(() => {
  mockApi.reset();
});

describe('a lesson whose hour has come (docs/83 §5.8)', () => {
  it('says so, offers only a cancel and «as usual», and nothing is chosen', async () => {
    openLeave(mockApi, [ADAM]);
    const row = await rowOf(ADAM);
    expect(within(row).getByText(W.started.mark)).toBeTruthy();
    expect(buttonsIn(row)).toEqual([S.choices.cancel, S.choices.keep]);
    expect(within(row).queryAllByRole('button', { pressed: true })).toEqual([]);
    expect(within(row).queryByText(W.nobody)).toBeNull();
    expect(saveButton()).toHaveProperty('disabled', true);
  });

  it('«as usual» tells nobody, and is sent only once it is chosen', async () => {
    openLeave(mockApi, [ADAM]);
    const row = await choose(ADAM, 'keep');
    expect(pressedIn(row)).toEqual([S.choices.keep]);
    expect(within(row).getByText(W.started.toldKeep)).toBeTruthy();
    expect(within(row).queryByText(S.told.keep)).toBeNull();
    mockApi.answer('POST', `/lessons/${ADAM.lesson.id}/keep-in-leave`, undefined);
    fireEvent.click(saveButton());
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  });
});

describe('who is told, and what the family reads (docs/83 §5.7)', () => {
  it('a lesson given back is not «this time only» and tells the one who had it', async () => {
    openLeave(mockApi, [{ ...YUSUF, proposed: REGULAR }]);
    const row = await rowOf(YUSUF);
    expect(within(row).getByText(S.toldGivenBack)).toBeTruthy();
    const note = screen.getByText(/تصل إلى الأسرة/);
    expect(note.textContent).toContain(HUDA.name);
    expect(note.textContent).not.toContain('هذه المرة فقط');
  });

  it('of several students the page never shows one family the other’s child', async () => {
    openLeave(mockApi, [TWO]);
    await rowOf(TWO);
    const note = screen.getByText(/تقرأ كل أسرة/);
    expect(note.textContent).toContain('زياد فهد');
    expect(note.textContent).toContain(OMAR.name);
    expect(note.textContent).not.toContain('سليم عادل');
  });
});

describe('the student’s name', () => {
  it('opens the student, each of several', async () => {
    openLeave(mockApi, [TWO]);
    const links = within(await rowOf(TWO)).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual(
      TWO.students.map(({ id, name }) => [name, `/admin/students/${id}`]),
    );
  });

  it('is only a name for who may not open students', async () => {
    openLeave(mockApi, [YUSUF], { keys: ['lessons.read', 'lessons.write'] });
    const row = await rowOf(YUSUF);
    expect(within(row).getByText('يوسف أحمد')).toBeTruthy();
    expect(within(row).queryByRole('link')).toBeNull();
  });
});

describe('the hours', () => {
  it('say whose they are, beside the days of the teacher', async () => {
    openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    expect(screen.getByText(t.schedule.zoneNote.replace('{city}', CITY))).toBeTruthy();
  });
});
