import { aPaperKind } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { FILE_ON, openSettings } from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));

const K = t.hr.paperKinds;
const D = K.dialog;
const residence = aPaperKind('residence').build();
/** A checkbox is named by its label and then its hint. */
const startsWith = (label: string) => new RegExp(`^${label}`);
const editName = K.edit.replace('{name}', 'إقامة');

const openDialog = async (button: string, title: string) => {
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return within(screen.getByRole('dialog', { name: title }));
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: t.common.save }));
const sent = () => mockApi.writes().map(({ method, path, body }) => ({ method, path, body }));

beforeEach(async () => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [residence] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
  await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
});
afterEach(() => mockApi.reset());

describe('editing a kind of paper', () => {
  it('opens with what is stored and sends only what changed', async () => {
    mockApi.onWrite(() => residence);
    const dialog = await openDialog(editName, editName);
    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: D.nameAr }).value).toBe('إقامة');
    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: D.remind }).value).toBe(
      '90، 30، 7',
    );
    expect(dialog.getByRole<HTMLInputElement>('textbox', { name: D.keep }).value).toBe('12');
    expect(
      dialog.getByRole<HTMLInputElement>('radio', { name: t.hr.papers.audiences.abroad }).checked,
    ).toBe(true);
    type(D.remind, '٦٠، ٣٠');
    fireEvent.click(dialog.getByRole('checkbox', { name: startsWith(D.active) }));
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([
      {
        method: 'PATCH',
        path: `/hr/paper-kinds/${residence.id}`,
        body: { remind_days: [60, 30], active: false },
      },
    ]);
  });

  it('empty fields mean no reminder and never deleted', async () => {
    mockApi.onWrite(() => residence);
    await openDialog(editName, editName);
    type(D.remind, '');
    type(D.keep, '');
    save();
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]?.body).toEqual({ remind_days: [], keep_months: null });
  });

  it('the same reminders typed in another order are no change: it closes and sends nothing', async () => {
    await openDialog(editName, editName);
    type(D.remind, '7 30 90');
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([]);
  });

  it.each([
    [D.remind, '30، قريبًا', D.remindError],
    [D.remind, '400', D.remindError],
    [D.remind, '1 2 3 4 5 6', D.remindError],
    [D.keep, '241', D.keepError],
    [D.keep, 'سنة', D.keepError],
    [D.keep, '1 2', D.keepError],
    [D.nameAr, '  ', t.common.required],
  ])('«%s» = «%s» is explained under its field and nothing is sent', async (label, value, why) => {
    await openDialog(editName, editName);
    type(label, value);
    save();
    expect(await screen.findByText(why)).toBeTruthy();
    expect(screen.getByRole('textbox', { name: label }).getAttribute('aria-invalid')).toBe('true');
    expect(sent()).toEqual([]);
  });

  it('two at once: a name somebody else took is said under the name, and what is typed stays', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'paper_kind_name_taken' })));
    await openDialog(editName, editName);
    type(D.nameAr, 'الهوية');
    save();
    expect(await screen.findByText(t.hr.papers.errors.paper_kind_name_taken)).toBeTruthy();
    const name = screen.getByRole<HTMLInputElement>('textbox', { name: D.nameAr });
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(name.value).toBe('الهوية');
  });
});

describe('a new kind of paper', () => {
  it('is sent whole, without a switch it does not have yet', async () => {
    mockApi.onWrite(() => aPaperKind().named(residence.id, 'رخصة').build());
    const dialog = await openDialog(K.add, D.create);
    expect(dialog.queryByRole('checkbox', { name: startsWith(D.active) })).toBeNull();
    type(D.nameAr, 'رخصة');
    type(D.remind, '30');
    fireEvent.click(dialog.getByRole('radio', { name: t.hr.papers.audiences.teachers }));
    fireEvent.click(dialog.getByRole('checkbox', { name: startsWith(D.required) }));
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([
      {
        method: 'POST',
        path: '/hr/paper-kinds',
        body: {
          name_ar: 'رخصة',
          name_en: null,
          audience: 'teachers',
          required: true,
          remind_days: [30],
          keep_months: null,
        },
      },
    ]);
  });

  it('closing the form keeps nothing, and the button opens it again', async () => {
    await openDialog(K.add, D.create);
    fireEvent.click(screen.getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await openDialog(K.add, D.create);
    expect(sent()).toEqual([]);
  });
});
