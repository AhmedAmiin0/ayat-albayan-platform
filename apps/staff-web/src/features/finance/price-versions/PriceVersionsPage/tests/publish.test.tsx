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
interface Change {
  pkg: 'standard' | 'bulk';
  minutes: '45' | '60';
  from: number;
  to: number;
}
const changeLine = ({ pkg, minutes, from, to }: Change) =>
  w.changeLine
    .replace('{package}', t.pricing.packages[pkg].name)
    .replace('{minutes}', t.pricing.durations[minutes])
    .replace('{from}', String(from))
    .replace('{to}', String(to));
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
    const confirm = within(await screen.findByRole('dialog', { name: w.confirmTitle }));
    expect(confirm.getByText(w.confirmBody)).toBeTruthy();
    expect(confirm.getByText(changeLine({ pkg: 'standard', minutes: '45', from: 190, to: 200 }))).toBeTruthy();
    expect(confirm.queryByText(w.bigChange)).toBeNull();
    const stale = vi.spyOn(client, 'invalidateQueries');
    mockApi.answer('POST', '/price-lists', V3);
    mockApi.answer('GET', '/price-lists', { versions: [V3, V2, V1] });
    fireEvent.click(confirm.getByRole('button', { name: w.publish }));
    expect(await screen.findByRole('table', { name: n(w.tableTitle, 3) })).toBeTruthy();
    const [sent] = posts();
    const data = structuredClone(V2.data);
    data.tiers[1].base[45] = 200;
    expect(sent?.body).toEqual({
      data,
      note: 'رمضان',
      clientRequestId: expect.any(String),
      basedOn: V2.id,
    });
    expect(stale).toHaveBeenCalledWith({ queryKey: ['price-lists'] });
    expect(stale).toHaveBeenCalledWith({ queryKey: ['money', 'quote'] });
    expect(screen.getByText(n(w.published, 3))).toBeTruthy();
    expect(screen.queryByRole('form', { name: n(w.draftTitle, 3) })).toBeNull();
  });

  it('a failed publish says so in the confirmation and keeps the draft', async () => {
    const { form } = await openDraft();
    type(price(form, t.pricing.packages.bulk.name, 60), '600');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    const confirm = within(await screen.findByRole('dialog', { name: w.confirmTitle }));
    mockApi.onWrite(() => Promise.reject(new ApiError(500, null)));
    fireEvent.click(confirm.getByRole('button', { name: w.publish }));
    expect(await confirm.findByText(w.error)).toBeTruthy();
    fireEvent.click(confirm.getByRole('button', { name: t.common.back }));
    expect((price(form, t.pricing.packages.bulk.name, 60) as HTMLInputElement).value).toBe('600');
  });

  it('a price moved by more than 30 % is flagged before it goes out', async () => {
    const { form } = await openDraft();
    type(price(form, t.pricing.packages.bulk.name, 60), '6000');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    const confirm = within(await screen.findByRole('dialog', { name: w.confirmTitle }));
    expect(confirm.getByText(changeLine({ pkg: 'bulk', minutes: '60', from: 505, to: 6000 }))).toBeTruthy();
    expect(confirm.getByText(w.bigChange)).toBeTruthy();
  });

  it('a newer version published meanwhile: says so, sends nothing more, reads the versions', async () => {
    const { form, client } = await openDraft();
    type(price(form, t.pricing.packages.bulk.name, 60), '600');
    fireEvent.click(form.getByRole('button', { name: w.publish }));
    const confirm = within(await screen.findByRole('dialog', { name: w.confirmTitle }));
    const stale = vi.spyOn(client, 'invalidateQueries');
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'price_list_stale' })));
    fireEvent.click(confirm.getByRole('button', { name: w.publish }));
    expect(await confirm.findByText(w.stale)).toBeTruthy();
    expect(confirm.queryByText(w.error)).toBeNull();
    expect(stale).toHaveBeenCalledWith({ queryKey: ['price-lists'] });
  });
});
