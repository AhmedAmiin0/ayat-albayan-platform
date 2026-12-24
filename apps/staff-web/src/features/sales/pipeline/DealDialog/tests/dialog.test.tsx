import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { DealDialog } from '@/features/sales/pipeline/DealDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

const D = t.crm.pipeline.deals;
const PIPELINE = 'd1000000-0000-4000-8000-000000000001';
const STAGES = [
  { id: 'd2000000-0000-4000-8000-000000000001', name: 'تواصل أول' },
  { id: 'd2000000-0000-4000-8000-000000000002', name: 'عرض السعر' },
];
const CONTACT = { id: 'd4000000-0000-4000-8000-000000000001', name: 'عميل أول', phone: null };
const BY_NUMBER = {
  id: 'd4000000-0000-4000-8000-000000000002',
  name: null,
  phone: '+966500006502',
};

function show(items: unknown[], stage: string | null = null) {
  mockApi.answer('GET', '/crm/pipeline/contacts', { items });
  const onSaved = vi.fn();
  const onClose = vi.fn();
  const onFailed = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <DealDialog
        pipelineId={PIPELINE}
        stages={STAGES}
        stage={stage}
        onSaved={onSaved}
        onFailed={onFailed}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return { onSaved, onFailed, onClose, dialog: screen.getByRole('dialog', { name: D.new }) };
}

const save = () => fireEvent.click(screen.getByRole('button', { name: D.save }));

describe('the deal dialog', () => {
  it('no contact found: says so', async () => {
    const { dialog } = show([]);
    expect(await within(dialog).findByText(D.noContact)).toBeTruthy();
  });

  it('lists contacts as radio options, by name or by the number left to right', async () => {
    show([CONTACT, BY_NUMBER]);
    expect(await screen.findByRole('radio', { name: 'عميل أول' })).toBeTruthy();
    const number = screen.getByRole('radio', { name: /6502/ });
    expect(number.closest('label')?.textContent).toBe('\u2066+966 50 000 6502\u2069');
  });

  it('searches as the person types', async () => {
    show([CONTACT]);
    fireEvent.change(screen.getByRole('searchbox', { name: D.contactSearch }), {
      target: { value: 'عميل' },
    });
    await waitFor(() =>
      expect(mockApi.reads().some((r) => r.path.includes('q=%D8%B9'))).toBe(true),
    );
  });

  it('field errors: no contact and an empty title, nothing sent', async () => {
    show([CONTACT]);
    await screen.findByRole('radio', { name: 'عميل أول' });
    save();
    expect(await screen.findByText(D.contactRequired)).toBeTruthy();
    expect(screen.getByText(D.titleRequired)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('a title over 60 characters is refused under its field', async () => {
    show([CONTACT]);
    fireEvent.click(await screen.findByRole('radio', { name: 'عميل أول' }));
    const title = screen.getByRole('textbox', { name: new RegExp(D.title) });
    fireEvent.change(title, { target: { value: 'ع'.repeat(61) } });
    save();
    await waitFor(() => expect(title.getAttribute('aria-invalid')).toBe('true'));
    expect(screen.getByText(D.titleTooLong)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('«+ إضافة» preselects its stage; saving sends the deal and closes', async () => {
    mockApi.onWrite(() => ({ deal_id: CONTACT.id, stage_id: STAGES[1]?.id, moved: true }));
    const { onSaved } = show([CONTACT], STAGES[1]?.id ?? null);
    expect(
      screen.getByRole<HTMLSelectElement>('combobox', { name: new RegExp(D.stage) }).value,
    ).toBe(STAGES[1]?.id);
    fireEvent.click(await screen.findByRole('radio', { name: 'عميل أول' }));
    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(D.title) }), {
      target: { value: '  باقة الأخوين ' },
    });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('باقة الأخوين'));
    expect(mockApi.writes()[0]).toMatchObject({
      method: 'POST',
      path: '/crm/pipeline/deals',
      body: {
        pipeline_id: PIPELINE,
        stage_id: STAGES[1]?.id,
        contact_id: CONTACT.id,
        title: 'باقة الأخوين',
      },
    });
  });

  it.each([
    [new TypeError('Failed to fetch'), D.failed],
    [new ApiError(500, { code: 'boom' }), D.failed],
    [new ApiError(404, { code: 'not_found' }), D.contactGone],
  ])('a failed save is said in words (%s)', async (error, words) => {
    mockApi.onWrite(() => Promise.reject(error));
    const { onFailed } = show([CONTACT]);
    fireEvent.click(await screen.findByRole('radio', { name: 'عميل أول' }));
    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(D.title) }), {
      target: { value: 'باقة' },
    });
    save();
    expect(await screen.findByText(words)).toBeTruthy();
    expect(onFailed).toHaveBeenCalledWith(words);
  });
});
