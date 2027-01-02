import type { StaffPerson } from '@ab/shared';
import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { renderHr } from '@/features/people/staff/testing/hr-harness';
import { HUDA, NOURA, pageOf } from '@/features/people/staff/testing/people';
import { StaffPicker } from '.';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

const P = t.hr.picker;
const picked: (StaffPerson | null)[] = [];

function Host({ initial = null }: { initial?: StaffPerson | null }) {
  const [person, setPerson] = useState(initial);
  const change = (next: StaffPerson | null) => {
    picked.push(next);
    setPerson(next);
  };
  return <StaffPicker legend="leader" value={person} onChange={change} />;
}
const names = () => screen.getAllByRole('radio').map((r) => r.closest('label')?.textContent);
const checked = () =>
  screen
    .getAllByRole<HTMLInputElement>('radio')
    .find((r) => r.checked)
    ?.closest('label')?.textContent;
const search = (value: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: P.search }), { target: { value } });
const many = Array.from({ length: 8 }, (_, i) =>
  aStaffMember().named(`f4000000-0000-4000-8000-00000000001${i}`, `شخص ${i}`).row(),
);

describe('choosing one person of the staff', () => {
  it('shows those who work now, with what they do, and nobody chosen', async () => {
    mockApi.answer('GET', '/hr/staff', pageOf([HUDA, NOURA]));
    renderHr(<Host />);
    await screen.findByRole('radio', { name: /نورة سالم/ });
    expect(names()).toEqual([P.none, 'هدى سمير معلم/ة', 'نورة سالم مبيعات']);
    expect(checked()).toBe(P.none);
  });

  it('a search asks the server, and the one chosen stays in sight', async () => {
    mockApi.answer('GET', '/hr/staff', pageOf([HUDA, NOURA]));
    mockApi.answer('GET', '/hr/staff?q=%D9%86%D9%88%D8%B1%D8%A9', pageOf([NOURA]));
    renderHr(<Host initial={{ id: HUDA.id, name: HUDA.name, avatar_url: null }} />);
    await screen.findByRole('radio', { name: /نورة سالم/ });
    search('نورة');
    await waitFor(() => expect(names()).toEqual([P.none, 'هدى سمير', 'نورة سالم مبيعات']));
    fireEvent.click(screen.getByRole('radio', { name: /نورة سالم/ }));
    expect(picked.at(-1)).toEqual({ id: NOURA.id, name: NOURA.name, avatar_url: null });
    fireEvent.click(screen.getByRole('radio', { name: P.none }));
    expect(picked.at(-1)).toBeNull();
  });

  it('of many it shows the first six and says how to reach the rest', async () => {
    mockApi.answer('GET', '/hr/staff', pageOf(many));
    renderHr(<Host />);
    await screen.findByRole('radio', { name: /شخص 5/ });
    expect(names()).toHaveLength(7);
    expect(screen.getByText(P.more)).toBeTruthy();
  });

  it('nobody on the staff yet is not a search without a match', async () => {
    mockApi.answer('GET', '/hr/staff', pageOf([]));
    mockApi.answer('GET', '/hr/staff?q=%D8%B9', pageOf([]));
    renderHr(<Host />);
    expect(await screen.findByText(P.empty)).toBeTruthy();
    search('ع');
    expect(await screen.findByText(P.nobody)).toBeTruthy();
    expect(names()).toEqual([P.none]);
  });

  it('a failed read says so and is tried again, and the one chosen is still there', async () => {
    mockApi.onRead(() => Promise.reject(new ApiError(500, {})));
    renderHr(<Host initial={{ id: HUDA.id, name: HUDA.name, avatar_url: null }} />);
    expect(await screen.findByText(P.loadError)).toBeTruthy();
    expect(checked()).toBe('هدى سمير');
    mockApi.onRead(() => pageOf([HUDA, NOURA]));
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(await screen.findByRole('radio', { name: /نورة سالم/ })).toBeTruthy();
    expect(screen.queryByText(P.loadError)).toBeNull();
  });
});
