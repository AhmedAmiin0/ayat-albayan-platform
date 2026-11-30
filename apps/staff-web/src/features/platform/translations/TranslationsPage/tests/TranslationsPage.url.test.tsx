import type { TranslationKeyRow } from '@ab/i18n';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { sectionLabel } from '@/features/platform/translations/TranslationsPage/section-label';
import { translationsUrl } from '@/features/platform/translations/translations-url.schemas';
import { renderTranslations } from './translations-harness';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.translations;
const ROW: TranslationKeyRow = {
  key: 'nav.leads',
  section: 'nav',
  ar: 'نص',
  en: 'Text',
  arOverride: null,
  enOverride: null,
};
const answer = (sections: string[]) =>
  apiFetch.mockResolvedValue({ items: [ROW], total: 120, page: 1, pageSize: 50, sections });
const keyCalls = () => apiFetch.mock.calls.filter(([p]) => String(p).startsWith('/i18n/keys'));

afterEach(() => vi.resetAllMocks());

describe('translations: sections by name, view in the URL (UX-R2-16)', () => {
  it('the section select names each section; an unnamed one shows its key', async () => {
    answer(['googleSync', 'notASection']);
    renderTranslations();
    const select = within(await screen.findByLabelText(w.section));
    expect(await select.findByRole('option', { name: w.sections.googleSync })).toBeTruthy();
    expect(select.getByRole('option', { name: 'notASection' })).toBeTruthy();
    expect(sectionLabel('dashboard')).toBe(w.sections.dashboard);
  });

  it('opens on the view the URL names', async () => {
    answer(['nav']);
    renderTranslations({ q: 'leads', section: 'nav', page: 2 });
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith(
        '/i18n/keys?page=2&pageSize=50&search=leads&section=nav',
      ),
    );
    expect(screen.getByLabelText(w.search)).toHaveProperty('value', 'leads');
  });

  it('typing waits for a pause: one request for the whole word, on page 1', async () => {
    answer(['nav']);
    const onSearch = vi.fn();
    renderTranslations({}, onSearch);
    await screen.findByRole('table');
    const before = keyCalls().length;
    const box = screen.getByLabelText(w.search);
    for (const q of ['l', 'le', 'lea', 'lead']) fireEvent.change(box, { target: { value: q } });
    expect(onSearch).toHaveBeenLastCalledWith({ q: 'lead', page: undefined });
    await waitFor(() =>
      expect(apiFetch).toHaveBeenLastCalledWith('/i18n/keys?page=1&pageSize=50&search=lead'),
    );
    expect(keyCalls().length - before).toBe(1);
  });

  it('clearing the search or the section drops it from the URL', async () => {
    answer(['nav']);
    const onSearch = vi.fn();
    renderTranslations({ q: 'x', section: 'nav' }, onSearch);
    await screen.findByRole('table');
    fireEvent.change(screen.getByLabelText(w.search), { target: { value: '' } });
    expect(onSearch).toHaveBeenLastCalledWith({ q: undefined, section: 'nav', page: undefined });
    fireEvent.change(screen.getByLabelText(w.section), { target: { value: '' } });
    expect(onSearch).toHaveBeenLastCalledWith({
      q: undefined,
      section: undefined,
      page: undefined,
    });
  });

  it('a bad URL value is dropped, not an error', () => {
    expect(translationsUrl.parse({ q: 'a'.repeat(200), page: 0, section: 5 })).toEqual({
      q: undefined,
      page: undefined,
      section: undefined,
    });
    expect(translationsUrl.parse({ page: 3 })).toEqual({ page: 3 });
  });
});

describe('translations: load states (UX-R2-92)', () => {
  it('a failed load says so with a retry that asks again', async () => {
    apiFetch.mockRejectedValueOnce(new Error('down'));
    renderTranslations();
    const retry = await screen.findByRole('button', { name: t.common.retry });
    answer(['nav']);
    fireEvent.click(retry);
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('a skeleton while the list loads, not a plain line', () => {
    apiFetch.mockReturnValue(new Promise(() => undefined));
    renderTranslations();
    expect(screen.queryByText(t.common.loading)?.closest('[aria-busy="true"]')).toBeTruthy();
  });
});
