import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { PricePlanSection } from '@/features/finance/price-versions';
import { STUDENT_ID, V1, V2 } from '@/features/finance/price-versions/price-versions-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
const perms = vi.hoisted(() => ({ list: ['pricing.read', 'pricing.manage'] }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/features/people/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePermissions: () => ({ permissions: perms.list, can: (p: string) => perms.list.includes(p) }),
}));

const p = t.priceVersions.plan;
const n = (text: string, v: number) => text.replace('{n}', String(v));
const PATH = `/students/${STUDENT_ID}/price-plan`;
const ref = (v: typeof V1) => ({ id: v.id, version: v.version });
const plan = (pinned: typeof V1 | null) => ({
  student_id: STUDENT_ID,
  pinned: pinned && ref(pinned),
  current: ref(V2),
});

function open(pinned: typeof V1 | null = V1) {
  mockApi.answer('GET', PATH, plan(pinned));
  mockApi.answer('GET', '/price-lists', { versions: [V2, V1] });
  return renderWithClient(<PricePlanSection studentId={STUDENT_ID} />);
}

async function openDialog() {
  await screen.findByText(n(t.priceVersions.version, 2));
  fireEvent.click(screen.getByRole('button', { name: p.change }));
  const dialog = within(await screen.findByRole('dialog', { name: p.change }));
  await dialog.findByRole('option', { name: new RegExp(n(t.priceVersions.version, 1)) });
  return dialog;
}

describe('«تغيير الخطة» on the student file (docs/71 Part 4)', () => {
  beforeEach(() => {
    mockApi.reset();
    perms.list = ['pricing.read', 'pricing.manage'];
  });

  it('hidden from staff without pricing.manage, and the plan is not read', () => {
    perms.list = ['pricing.read'];
    open();
    expect(screen.queryByRole('button', { name: p.change })).toBeNull();
    expect(mockApi.reads()).toEqual([]);
  });

  it('shows the pinned version and the newest one', async () => {
    open();
    const section = within(await screen.findByRole('region', { name: p.title }));
    expect(await section.findByText(n(t.priceVersions.version, 1))).toBeTruthy();
    expect(section.getByText(n(t.priceVersions.version, 2))).toBeTruthy();
  });

  it('a student with no package yet reads «غير مثبّت بعد»', async () => {
    open(null);
    expect(await screen.findByText(p.notPinned)).toBeTruthy();
    expect(screen.getByText(p.notPinnedHint)).toBeTruthy();
  });

  it('the picker marks the current version and the student own one', async () => {
    open();
    const dialog = await openDialog();
    const marked = (mark: string, v: number) =>
      mark.replace('{version}', n(t.priceVersions.version, v)).replace(/[()]/g, '\\$&');
    const own = new RegExp(marked(p.optionOwn, 1));
    expect(dialog.getByRole('option', { name: own })).toBeTruthy();
    const current = new RegExp(marked(p.optionCurrent, 2));
    expect(dialog.getByRole('option', { name: current })).toBeTruthy();
  });

  it('moves the student to the picked version, says it is recorded, then refreshes prices', async () => {
    const client = open();
    const dialog = await openDialog();
    expect(dialog.getByText(p.recorded)).toBeTruthy();
    fireEvent.change(dialog.getByLabelText(p.pick), { target: { value: V2.id } });
    const stale = vi.spyOn(client, 'invalidateQueries');
    mockApi.answer('PUT', PATH, plan(V2));
    fireEvent.click(dialog.getByRole('button', { name: p.confirm }));
    expect(await screen.findByText(n(p.changed, 2))).toBeTruthy();
    const put = mockApi.writes().find((r) => r.method === 'PUT');
    expect(put?.body).toEqual({ priceListId: V2.id });
    expect(stale).toHaveBeenCalledWith({ queryKey: ['money', 'quote'] });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the version the student already has cannot be picked again', async () => {
    open();
    const dialog = await openDialog();
    fireEvent.change(dialog.getByLabelText(p.pick), { target: { value: V1.id } });
    expect(dialog.getByText(p.same)).toBeTruthy();
    const confirm = dialog.getByRole<HTMLButtonElement>('button', { name: p.confirm });
    expect(confirm.disabled).toBe(true);
  });

  it('a refused change says so and keeps the dialog open', async () => {
    open();
    const dialog = await openDialog();
    mockApi.onWrite(() => Promise.reject(new ApiError(500, null)));
    fireEvent.click(dialog.getByRole('button', { name: p.confirm }));
    expect(await dialog.findByText(p.error)).toBeTruthy();
  });
});
