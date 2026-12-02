import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2, v2Content } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const v2 = t.reports.v2;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('the new report form: several surahs and track notes', () => {
  it('a new part takes several surahs at once; each track has its own note field', async () => {
    await openV2({ read: apiFetch, report: { content: v2Content({}) } });
    const [recited] = screen.getAllByRole('button', { name: v2.pickRange });
    if (recited) fireEvent.click(recited);
    const dialog = screen.getByRole('dialog', { name: v2.segment.recited });
    for (const name of [/سورة الإخلاص/, /سورة الفلق/])
      fireEvent.click(within(dialog).getByRole('button', { name }));
    fireEvent.click(within(dialog).getByRole('button', { name: v2.picker.done }));
    expect(screen.getByRole('button', { name: 'سورة الإخلاص · الآيات 1–4' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'سورة الفلق · الآيات 1–5' })).toBeTruthy();
    const note = screen.getByRole('textbox', {
      name: v2.trackNote.replace('{track}', v2.segment.recited),
    });
    fireEvent.change(note, { target: { value: 'من الآية ١' } });
    expect(note).toHaveProperty('value', 'من الآية ١');
    expect(note.getAttribute('maxlength')).toBe('1000');
    expect(screen.getAllByRole('textbox', { name: new RegExp(v2.trackNote.replace('{track}', '')) }))
      .toHaveLength(3);
  });
});
