import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { studentListItemFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { StudentStep, type StudentStepProps } from './StudentStep';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const OWN = '+966501234567';
const PRIMARY = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
const REEM = studentListItemFixture({
  id: 's-2',
  name: 'ريم',
  code: 'AB-0190',
  guardian_name: 'أم ريم',
  guardian_phone: '+201001234567',
});
const COUSIN = studentListItemFixture({
  id: 's-3',
  name: 'مها',
  guardian_name: 'أم سهيلة',
  guardian_phone: OWN,
});
const SELF = studentListItemFixture({ id: PRIMARY.id, name: PRIMARY.name, guardian_phone: OWN });

function renderStep(props: Partial<StudentStepProps> = {}) {
  const page = { items: [SELF, REEM, COUSIN], total: 3, page: 1, pageSize: 20 };
  mockApi.onRead(() => Promise.resolve(page));
  const all: StudentStepProps = {
    primary: PRIMARY,
    siblings: [],
    picked: [PRIMARY],
    onPicked: vi.fn(),
    onOpenStudent: vi.fn(),
    guests: [],
    familyPhone: OWN,
    onAddGuest: vi.fn(),
    onRemove: vi.fn(),
    ...props,
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <StudentStep {...all} />
    </QueryClientProvider>,
  );
  return all;
}

async function search(): Promise<void> {
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
    target: { value: 'ر' },
  });
  fireEvent.submit(screen.getByRole('search'));
  await screen.findByRole('group', { name: REEM.name });
}
const row = (name: string) => within(screen.getByRole('group', { name }));
const ADD = { name: t.booking.addToLesson };

afterEach(() => mockApi.reset('read'));

describe('StudentStep: a group lesson of several families (R-SCH-06)', () => {
  it('adds a student of another family to the lesson, without leaving the wizard', async () => {
    const props = renderStep();
    expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
    await search();
    fireEvent.click(row(REEM.name).getByRole('button', ADD));
    expect(props.onAddGuest).toHaveBeenCalledWith(REEM);
    expect(props.onOpenStudent).not.toHaveBeenCalled();
  });

  it('still opens a found student from their name', async () => {
    const props = renderStep();
    await search();
    fireEvent.click(row(REEM.name).getByRole('button', { name: new RegExp(REEM.name) }));
    expect(props.onOpenStudent).toHaveBeenCalledWith(REEM.id);
  });

  it('offers no add for the student, a picked one or the same family', async () => {
    renderStep({ picked: [PRIMARY, { id: REEM.id, name: REEM.name, code: REEM.code }] });
    await search();
    for (const name of [SELF.name, REEM.name, COUSIN.name]) {
      expect(row(name).queryByRole('button', ADD)).toBeNull();
    }
  });

  it('a makeup keeps one family', async () => {
    renderStep({ single: true });
    expect(screen.queryByText(t.booking.groupHint)).toBeNull();
    await search();
    expect(screen.queryByRole('button', ADD)).toBeNull();
  });

  it('without a student yet a search only opens the one found', async () => {
    renderStep({ primary: null, picked: [] });
    await search();
    expect(screen.queryByRole('button', ADD)).toBeNull();
  });

  it('shows a picked student of another family with their guardian, and removes them', () => {
    const picked = [PRIMARY, { id: REEM.id, name: REEM.name, code: REEM.code }];
    const guests = [{ id: REEM.id, guardianName: 'أم ريم', guardianPhone: REEM.guardian_phone }];
    const props = renderStep({ picked, guests });
    const lesson = within(screen.getByRole('group', { name: t.booking.studentsPicked }));
    const other = within(lesson.getByRole('group', { name: REEM.name }));
    expect(other.getByText(`${t.booking.otherFamily} · أم ريم`)).toBeTruthy();
    fireEvent.click(other.getByRole('button', { name: t.booking.removeFromLesson }));
    expect(props.onRemove).toHaveBeenCalledWith(REEM.id);
  });
});

const FIVE = [1, 2, 3, 4, 5].map((n) => ({
  id: `o-${n}`,
  guardianName: 'وليّ',
  guardianPhone: `+2010000000${n}`,
}));
const lessonWith = (guests: typeof FIVE) => ({
  picked: [PRIMARY, ...guests.map((g) => ({ id: g.id, name: g.id, code: null }))],
  guests,
});

describe('StudentStep: at most five other families (FAMILY_INVOICES_MAX)', () => {
  it('offers no add to a sixth family', async () => {
    renderStep(lessonWith(FIVE));
    await search();
    expect(row(REEM.name).queryByRole('button', ADD)).toBeNull();
  });

  it('still adds a sibling of a family already in the lesson', async () => {
    const reemFamily = (g: (typeof FIVE)[number], i: number) =>
      i === 0 ? { ...g, guardianPhone: REEM.guardian_phone } : g;
    renderStep(lessonWith(FIVE.map(reemFamily)));
    await search();
    expect(row(REEM.name).getByRole('button', ADD)).toBeTruthy();
  });
});
