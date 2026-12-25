import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showStep } from './teacher-step.fixture';
import { ALI, byPart, cardsOf, MAN, SARA, SECOND, WOMAN } from './teacher-step-data.fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const answers = (lists: Record<string, unknown[]>) => mockApi.onRead(byPart(lists));
const ONLY = { girl_list: 'women_only' } as const;
const FIRST = { girl_list: 'women_first' } as const;
const teacher = (name: string) => screen.findByRole('radio', { name: new RegExp(name) });
const genderChips = () => screen.queryByRole('group', { name: t.booking.genderPref });
const G = t.genderRule;

afterEach(cleanup);

describe('the teacher step for a girl while only women teach girls (R-OPEN)', () => {
  it('asks for her list and says why there is no choice of gender', async () => {
    answers({ [`studentId=${SARA.id}`]: cardsOf(ONLY, WOMAN) });
    showStep({ draft: { students: [SARA] } });
    await teacher('أبرار');
    expect(screen.getByText(G.listNote)).toBeTruthy();
    expect(genderChips()).toBeNull();
  });

  it('names the man who teaches her today and does not pick him beforehand', async () => {
    const [hers, woman] = [
      { ...MAN, ...ONLY, current_man: true },
      { ...WOMAN, ...ONLY },
    ];
    answers({ [SARA.id]: [hers, woman] });
    const seen = showStep({
      draft: { students: [SARA] },
      hint: { teacherId: MAN.id, startsAt: null },
    });
    const card = await teacher('عمر');
    expect(card).toHaveProperty('checked', false);
    expect(screen.getByText(G.hers)).toBeTruthy();
    expect(screen.getByText(G.hersNote)).toBeTruthy();
    fireEvent.click(card);
    expect(seen.draft.teacher?.id).toBe(MAN.id);
  });

  it('picks him when a person has just chosen to continue with him', async () => {
    answers({ [SARA.id]: [{ ...MAN, ...ONLY, current_man: true }] });
    const picks = ['2026-10-04T14:00:00.000Z'];
    showStep({
      draft: { students: [SARA] },
      hint: { teacherId: MAN.id, startsAt: null, picks },
    });
    await vi.waitFor(async () => expect(await teacher('عمر')).toHaveProperty('checked', true));
  });

  it('a wish for a man made for the brother can be taken back beside the sister', async () => {
    const hers = { ...MAN, ...ONLY, current_man: true };
    answers({ [ALI.id]: [MAN], [SARA.id]: [hers] });
    showStep({ draft: { students: [ALI, SARA], genderPref: 'male' } });
    await teacher('عمر');
    expect(genderChips()).toBeTruthy();
  });

  it('offers a brother and a sister only the teachers who may teach both', async () => {
    answers({ [ALI.id]: [MAN, WOMAN, SECOND], [SARA.id]: cardsOf(ONLY, WOMAN) });
    showStep({ draft: { students: [ALI, SARA] } });
    await teacher('أبرار');
    expect(screen.queryByText('عمر')).toBeNull();
    expect(screen.queryByText('هدى')).toBeNull();
    expect(screen.getByText(G.listNote)).toBeTruthy();
  });
});

describe('the teacher step for a girl while men may teach girls too', () => {
  it('says woman or man on each card, keeps the choice, picks no man beforehand', async () => {
    answers({ [SARA.id]: cardsOf(FIRST, WOMAN, MAN) });
    showStep({ draft: { students: [SARA] }, hint: { teacherId: MAN.id, startsAt: null } });
    expect(await teacher(`عمر.*${G.man}`)).toHaveProperty('checked', false);
    expect(await teacher(`أبرار.*${G.woman}`)).toBeTruthy();
    expect(screen.queryByText(G.listNote)).toBeNull();
    expect(genderChips()).toBeTruthy();
  });
});

describe('the teacher step for everybody else', () => {
  it('stays as it was: the choice of gender, no tags, the hinted teacher picked', async () => {
    answers({ [ALI.id]: [MAN, WOMAN] });
    showStep({ draft: { students: [ALI] }, hint: { teacherId: MAN.id, startsAt: null } });
    await vi.waitFor(async () => expect(await teacher('عمر')).toHaveProperty('checked', true));
    expect(genderChips()).toBeTruthy();
    expect([G.listNote, G.hers].map((x) => screen.queryByText(x))).toEqual([null, null]);
  });

  it('shows the alert when one child’s list fails', async () => {
    answers({ [ALI.id]: [MAN] });
    showStep({ draft: { students: [ALI, SARA] } });
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(screen.queryByRole('radio', { name: /عمر/ })).toBeNull();
  });
});
