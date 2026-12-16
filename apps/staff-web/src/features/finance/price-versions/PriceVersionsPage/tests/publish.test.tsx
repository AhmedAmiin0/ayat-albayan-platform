import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { PriceVersionsPage } from '@/features/finance/price-versions';
import { V1, V2 } from '@/features/finance/price-versions/price-versions-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.priceVersions;
const n = (text: string, v: number) => text.replace('{n}', String(v));
const V3 = { ...V2, id: '5d0c6f1e-5555-4a8e-9b00-000000000005', version: 3, note: 'رمضان' };

async function openDraft() {
  mockApi.answer('GET', '/price-lists', { versions: [V2, V1] });
  const client = renderWithClient(<PriceVersionsPage />);
  fireEvent.click(await screen.findByRole('button', { name: w.newVersion }));
  return { client, form: within(await screen.findByRole('form', { name: n(w.draftTitle, 3) })) };
}

type Form = Awaited<ReturnType<typeof openDraft>>['form'];
const price = (form: Form, pkg: string, minutes: number) =>
  within(form.getByRole('group', { name: new RegExp(pkg) })).getByLabelText(
    t.pricing.durations[String(minutes) as '30'],
  );
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const posts = () => mockApi.writes().filter((r) => r.path === '/price-lists');

describe('«نسخة جديدة» → «نشر» (docs/71 Part 4: a version is published once)', () => {
  afterEach(() => mockApi.reset());

  it('copies the current version prices into the draft', async () => {
    const { form } = await openDraft();
    const standard = t.pricing.packages.standard.name;
    expect((price(form, standard, 45) as HTMLInputElement).value).toBe('190');
    expect(screen.queryByRole('button', { name: w.newVersion })).toBeNull();
  });

  it('a price that is not a whole SAR amount is named under its field; nothing is sent', async () => {
    const { form } = await openDraft();
    type(price(form, t.pricing.packages.premium.name, 30), '0');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    expect(await form.findByText(w.invalidPrice)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(posts()).toEqual([]);
  });

  it('an unchanged draft says so on the form line', async () => {
    const { form } = await openDraft();
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    expect(await form.findByText(w.unchanged)).toBeTruthy();
    expect(posts()).toEqual([]);
  });

  it('confirms that old students keep their prices, publishes, then shows the new version', async () => {
    const { form, client } = await openDraft();
    type(price(form, t.pricing.packages.standard.name, 45), '200');
    type(form.getByLabelText(w.note), ' رمضان ');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    const confirm = within(await screen.findByRole('dialog', { name: n(w.confirmTitle, 3) }));
    expect(confirm.getByText(w.confirmBody)).toBeTruthy();
    const stale = vi.spyOn(client, 'invalidateQueries');
    mockApi.answer('POST', '/price-lists', V3);
    mockApi.answer('GET', '/price-lists', { versions: [V3, V2, V1] });
    fireEvent.click(confirm.getByRole('button', { name: w.publish }));
    expect(await screen.findByRole('table', { name: n(w.tableTitle, 3) })).toBeTruthy();
    const [sent] = posts();
    const data = structuredClone(V2.data);
    data.tiers[1].base[45] = 200;
    expect(sent?.body).toEqual({ data, note: 'رمضان', clientRequestId: expect.any(String) });
    expect(stale).toHaveBeenCalledWith({ queryKey: ['price-lists'] });
    expect(stale).toHaveBeenCalledWith({ queryKey: ['money', 'quote'] });
    expect(screen.getByText(n(w.published, 3))).toBeTruthy();
    expect(screen.queryByRole('form', { name: n(w.draftTitle, 3) })).toBeNull();
  });

  it('a failed publish says so in the confirmation and keeps the draft', async () => {
    const { form } = await openDraft();
    type(price(form, t.pricing.packages.bulk.name, 60), '600');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    const confirm = within(await screen.findByRole('dialog', { name: n(w.confirmTitle, 3) }));
    mockApi.onWrite(() => Promise.reject(new ApiError(500, null)));
    fireEvent.click(confirm.getByRole('button', { name: w.publish }));
    expect(await confirm.findByText(w.error)).toBeTruthy();
    fireEvent.click(confirm.getByRole('button', { name: t.common.back }));
    expect((price(form, t.pricing.packages.bulk.name, 60) as HTMLInputElement).value).toBe('600');
  });
});
