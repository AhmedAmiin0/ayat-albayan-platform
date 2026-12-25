import { byPath, mockCall } from '@ab/testing/mock-call';
import type { StudentRef } from '@ab/shared';
import { t } from '@ab/web-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import {
  ALI,
  cardsOf,
  MAN,
  SARA,
  WOMAN,
} from '@/features/teaching/booking/steps/slots/TeacherStep/tests/teacher-step-data.fixture';
import { next, respond, SLOT } from '@/features/teaching/booking/wizard-fixture';
import { BookingWizard, type BookingWizardProps } from '@/features/teaching/booking/BookingWizard';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

const SISTER: StudentRef = { ...SARA, status: 'trial' };
const FOR_GIRL = cardsOf({ girl_list: 'women_only' }, WOMAN);
const BOOKED = {
  rule_id: null,
  student_ids: [ALI.id],
  guardian_ids: ['g-1'],
  lessons: [{ id: 'l-1', starts_at: SLOT, ends_at: SLOT }],
  message_ids: [],
  invoice_id: null,
};

const draftFor = (students: BookingDraft['students']): BookingDraft => ({
  ...emptyDraft({ kind: 'trial' }),
  students,
  teacher: MAN,
  startsAt: SLOT,
});

const teacher = (name: string) => screen.findByRole('radio', { name: new RegExp(name) });
const step = (key: 'teacher' | 'package' | 'review') =>
  screen.findByRole('region', { name: t.booking.steps[key] });
const nextButton = () => screen.getByRole('button', { name: t.booking.next });

function open(props: Pick<BookingWizardProps, 'initial'> & Partial<BookingWizardProps>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BookingWizard primary={null} siblings={[]} onOpenStudent={vi.fn()} {...props} />
    </QueryClientProvider>,
  );
  return client;
}

describe('BookingWizard: a teacher whom the list of another child leaves out (R-OPEN-01)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    mockApi.onRead(
      byPath((path: string) => {
        if (!path.startsWith('/booking/teachers')) return respond(path);
        return path.includes(SARA.id) ? FOR_GIRL : [MAN, WOMAN];
      }),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset();
  });

  it('no later step stands on him: back on the teacher step, and no way on', async () => {
    const onProgress = vi.fn();
    open({ initial: draftFor([SARA]), initialStep: 'review', onProgress });
    expect(await step('teacher')).toBeTruthy();
    expect(await teacher(WOMAN.display_name_ar)).toHaveProperty('checked', false);
    expect(screen.getByText(t.genderRule.listNote)).toBeTruthy();
    expect(nextButton()).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: t.booking.submit })).toBeNull();
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ step: 'teacher' }));
  });

  it('a woman picked instead leads on step by step, without his start', async () => {
    open({ initial: draftFor([SARA]), initialStep: 'review' });
    await step('teacher');
    fireEvent.click(await teacher(WOMAN.display_name_ar));
    expect(await step('teacher')).toBeTruthy();
    next();
    expect(await step('package')).toBeTruthy();
    next();
    expect(nextButton()).toHaveProperty('disabled', true);
  });

  it('he is picked again once the sister is taken out of the lesson', async () => {
    const primary = { id: ALI.id, name: ALI.name, code: ALI.code };
    open({ initial: draftFor([ALI]), primary, siblings: [SISTER] });
    const sister = await screen.findByRole('checkbox', { name: new RegExp(SARA.name) });
    fireEvent.click(sister);
    next();
    await screen.findByText(t.genderRule.listNote);
    expect(nextButton()).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: t.booking.back }));
    fireEvent.click(await screen.findByRole('checkbox', { name: new RegExp(SARA.name) }));
    next();
    expect(await teacher(MAN.display_name_ar)).toHaveProperty('checked', true);
    expect(nextButton()).toHaveProperty('disabled', false);
  });

  it('a finished booking stays on screen, whatever the list says afterwards', async () => {
    mockApi.onWrite(({ path }) => (path === '/booking' ? BOOKED : { conflicts: [] }));
    const onProgress = vi.fn();
    const client = open({ initial: draftFor([ALI]), initialStep: 'review', onProgress });
    fireEvent.click(await screen.findByRole('button', { name: t.booking.submit }));
    expect(await screen.findByRole('heading', { name: t.booking.booked })).toBeTruthy();
    mockApi.onRead(
      byPath((path: string) => (path.includes('/teachers') ? [WOMAN] : respond(path))),
    );
    await act(async () => {
      await client.invalidateQueries({ queryKey: ['booking'] });
      // The answer reaches the page one timer later.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByRole('heading', { name: t.booking.booked })).toBeTruthy();
    const kept = { step: 'review', booked: true, draft: { teacher: MAN } };
    expect(onProgress.mock.calls.at(-1)?.[0]).toMatchObject(kept);
  });
});
