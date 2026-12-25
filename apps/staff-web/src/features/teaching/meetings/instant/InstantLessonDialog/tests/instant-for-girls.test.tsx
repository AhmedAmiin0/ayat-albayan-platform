import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { STUDENT, TEACHER } from '@/features/teaching/meetings/instant/instant.fixture';
import { InstantLessonDialog } from '@/features/teaching/meetings/instant/InstantLessonDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ALI = { ...STUDENT, id: '0b5e7d1a-2c3d-4e5f-9a8b-7c6d5e4f3a2b', name: 'علي' };
const SARA = { ...STUDENT, id: '1c6f8e2b-3d4e-4f5a-8b9c-8d7e6f5a4b3c', name: 'سارة' };
const MAN = { ...TEACHER, id: 'e8888888-8888-4888-8888-888888888882', display_name_ar: 'عمر' };

type Answer = () => Promise<unknown>;

/** The teachers offered to the boy at once, those offered to the girl whenever `hers` answers. */
const offer = (his: readonly object[], hers: Answer) =>
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/students'))
      return { items: [ALI, SARA], total: 2, page: 1, pageSize: 25 };
    return path.includes(SARA.id) ? hers() : his;
  });

const teacherField = () => screen.getByLabelText<HTMLSelectElement>(new RegExp(t.meetings.teacher));
const add = async (name: string) =>
  fireEvent.click(await screen.findByRole('checkbox', { name: new RegExp(name) }));
const teacherLists = () => mockApi.reads().filter(({ path }) => path.includes('/teachers'));
const start = () => fireEvent.click(screen.getByRole('button', { name: t.meetings.start }));

function search() {
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
    target: { value: 'سهيلة' },
  });
  fireEvent.submit(screen.getByRole('search'));
}

async function pickForAli(teacher: typeof TEACHER) {
  search();
  await add(ALI.name);
  await screen.findByRole('option', { name: teacher.display_name_ar });
  fireEvent.change(teacherField(), { target: { value: teacher.id } });
}

describe('«حلقة فورية» with a girl (R-OPEN)', () => {
  beforeEach(() => {
    offer([MAN, TEACHER], async () => [{ ...TEACHER, girl_list: 'women_only' }]);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <InstantLessonDialog onClose={vi.fn()} onStarted={vi.fn()} />
      </QueryClientProvider>,
    );
  });
  afterEach(() => {
    cleanup();
    mockApi.reset();
  });

  it('a girl beside a boy: the teacher picked before is gone when he may not teach her', async () => {
    await pickForAli(MAN);
    await add(SARA.name);
    expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
    expect(Array.from(teacherField().options).map((o) => o.value)).toEqual(['', TEACHER.id]);
    start();
    expect(teacherField().getAttribute('aria-invalid')).toBe('true');
    expect(mockApi.writes()).toEqual([]);
  });

  it('keeps the picked teacher over a change made while another list loads', async () => {
    const waiting: ((teachers: object[]) => void)[] = [];
    offer([TEACHER], () => new Promise((resolve) => waiting.push(resolve)));
    await pickForAli(TEACHER);
    await add(SARA.name);
    fireEvent.change(screen.getByLabelText(new RegExp(t.meetings.duration)), {
      target: { value: '45' },
    });
    await vi.waitFor(() => expect(waiting).toHaveLength(1));
    waiting.forEach((answer) => answer([TEACHER]));
    await vi.waitFor(() => expect(teacherField().value).toBe(TEACHER.id));
  });

  it('a girl whose program only men teach: the field says that no woman is free', async () => {
    offer([MAN], async () => []);
    search();
    await add(SARA.name);
    expect(await screen.findByText(t.genderRule.nobody)).toBeTruthy();
    expect(teacherField().options).toHaveLength(1);
  });

  it('a program nobody teaches at all is no matter of women', async () => {
    offer([], async () => []);
    search();
    await add(SARA.name);
    await vi.waitFor(() => expect(teacherLists()).toHaveLength(2));
    await act(async () => undefined);
    expect(screen.queryByText(t.genderRule.nobody)).toBeNull();
  });

  it('asks for anybody only over an empty list, and says nothing before it is answered', async () => {
    const waiting: ((teachers: object[]) => void)[] = [];
    mockApi.onRead(({ path }) => {
      if (path.startsWith('/students')) return { items: [SARA], total: 1, page: 1, pageSize: 25 };
      return path.includes(SARA.id) ? [] : new Promise((resolve) => waiting.push(resolve));
    });
    search();
    await add(SARA.name);
    await vi.waitFor(() => expect(waiting).toHaveLength(1));
    expect(screen.queryByText(t.genderRule.nobody)).toBeNull();
    waiting.forEach((answer) => answer([MAN]));
    expect(await screen.findByText(t.genderRule.nobody)).toBeTruthy();
  });

  it('says why a man was refused for a girl', async () => {
    mockApi.onWrite(async () => {
      throw new ApiError(409, { code: 'gender_rule' });
    });
    await pickForAli(TEACHER);
    start();
    expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
  });
});
