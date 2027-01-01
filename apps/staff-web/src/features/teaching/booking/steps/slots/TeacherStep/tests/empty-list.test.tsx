import { byPath, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showStep } from './teacher-step.fixture';
import { ALI, byPart, MAN, SARA } from './teacher-step-data.fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const answers = (lists: Record<string, unknown[]>) => mockApi.onRead(byPart(lists));
const genderChips = () => screen.queryByRole('group', { name: t.booking.genderPref });
const G = t.genderRule;

afterEach(() => {
  cleanup();
  mockApi.reset();
});

describe('the teacher step when nobody may teach her (R-OPEN)', () => {
  it('says so when no woman is free, also for a girl who is only typed in', async () => {
    answers({ 'studentGender=female': [], 'program=quran': [MAN] });
    const newStudent = { name: '', guardianName: '', guardianPhone: '', gender: 'female' as const };
    showStep({ draft: { newStudent } });
    expect(await screen.findByText(G.nobody)).toBeTruthy();
    expect(screen.queryByText(t.booking.noTeachers)).toBeNull();
    expect(genderChips()).toBeNull();
  });

  it('an empty list of a girl shows the words alone, with no choice of gender above', async () => {
    answers({ [SARA.id]: [], 'program=quran': [MAN] });
    showStep({ draft: { students: [SARA] } });
    expect(await screen.findByText(G.nobody)).toBeTruthy();
    expect(genderChips()).toBeNull();
    expect(screen.queryByText(G.listNote)).toBeNull();
    expect(screen.getByRole('group', { name: t.booking.program })).toBeTruthy();
  });

  it('a program nobody teaches at all is no matter of women, for a girl too', async () => {
    answers({ [SARA.id]: [], 'program=quran': [] });
    showStep({ draft: { students: [SARA] } });
    expect(await screen.findByText(t.booking.noTeachers)).toBeTruthy();
    expect(screen.queryByText(G.nobody)).toBeNull();
    expect(genderChips()).toBeTruthy();
  });

  it('says so for a girl on file whose gender the page does not know', async () => {
    let answerForAnybody: (teachers: object[]) => void = () => undefined;
    const forAnybody = new Promise<object[]>((resolve) => (answerForAnybody = resolve));
    mockApi.onRead(byPath((path: string) => (path.includes(ALI.id) ? [] : forAnybody)));
    showStep({ draft: { students: [ALI] } });
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(2));
    expect(genderChips()).toBeNull();
    answerForAnybody([MAN]);
    expect(await screen.findByText(G.nobody)).toBeTruthy();
    expect(genderChips()).toBeNull();
  });

  it('says so when a woman was wished for, though the page does not know her gender', async () => {
    answers({ [ALI.id]: [], 'program=quran': [] });
    showStep({ draft: { students: [ALI], genderPref: 'female' } });
    expect(await screen.findByText(G.nobody)).toBeTruthy();
  });

  it('shows the alert, not a guess, when the second question fails', async () => {
    answers({ [ALI.id]: [] });
    showStep({ draft: { students: [ALI] } });
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(screen.queryByText(t.booking.noTeachers)).toBeNull();
  });

  it('an empty list of men points to the choice, not to missing women', async () => {
    answers({ [SARA.id]: [], 'program=quran': [MAN] });
    showStep({ draft: { students: [SARA], genderPref: 'male' } });
    expect(await screen.findByText(t.booking.noTeachers)).toBeTruthy();
    expect(genderChips()).toBeTruthy();
  });
});
