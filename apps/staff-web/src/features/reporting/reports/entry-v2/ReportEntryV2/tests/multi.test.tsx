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
    expect(
      screen.getAllByRole('textbox', { name: new RegExp(v2.trackNote.replace('{track}', '')) }),
    ).toHaveLength(3);
  });

  it('a track takes whole juz from its own picker; each is graded and removed on its own', async () => {
    await openV2({ read: apiFetch, report: { content: v2Content({}) } });
    const revision = screen.getByRole('region', { name: v2.segment.revision });
    fireEvent.click(within(revision).getByRole('button', { name: v2.addJuz }));
    const dialog = screen.getByRole('dialog', {
      name: `${v2.picker.juzTitle} · ${v2.segment.revision}`,
    });
    for (const name of [/^الجزء 30 /, /^الجزء 29 /])
      fireEvent.click(within(dialog).getByRole('button', { name }));
    fireEvent.click(within(dialog).getByRole('button', { name: v2.picker.done }));
    expect(within(revision).getByText('الجزء 30 (عم)')).toBeTruthy();
    const rate = within(revision).getByRole('group', {
      name: v2.rateOf.replace('{title}', 'الجزء 29 (تبارك)'),
    });
    fireEvent.click(within(rate).getByRole('radio', { name: t.enums.grade.good }));
    expect(within(rate).getByRole('radio', { name: t.enums.grade.good })).toHaveProperty(
      'checked',
      true,
    );
    const [first] = within(revision).getAllByRole('button', { name: v2.removeJuz });
    if (first) fireEvent.click(first);
    expect(within(revision).queryByText('الجزء 30 (عم)')).toBeNull();
    expect(within(revision).getByText('الجزء 29 (تبارك)')).toBeTruthy();
  });
});
