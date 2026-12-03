import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { FATMA } from './teacher-detail.fixtures';
import { renderPage as renderWith } from './teacher-detail.testing';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const renderPage = () => renderWith(mockApi);

describe('TeacherDetailPage (R-TCH-01, R-TCH-02, docs/07 §8)', () => {
  it('heads the profile with the name cartouche, status chip and the meta line', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'فاطمة الزهراء' })).toBeTruthy();
    const chip = screen.getByText(t.enums.teacherStatus.active).parentElement;
    expect(chip?.querySelector('[data-glyph="fill"]')).toBeTruthy();
    expect(
      screen.getByText(
        `${t.teachers.genderLabel.female}${t.common.listSeparator}${t.enums.program.quran}`,
      ),
    ).toBeTruthy();
    expect(screen.getAllByText('+20 10 6612 3049')[0]?.getAttribute('dir')).toBe('ltr');
    expect(
      screen.getByRole('link', { name: 'meet.google.com/xqa-ngdu-fpe' }).getAttribute('href'),
    ).toBe(FATMA.meeting_link);
  });

  it('opens on the availability tab: the week editor only (UX-R2-74)', async () => {
    renderPage();
    const tab = await screen.findByRole('tab', { name: t.availability.title });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByRole('table', { name: t.availability.title })).toBeTruthy();
    expect(screen.queryByText(`${t.availability.reason}: سفر`)).toBeNull();
    expect(screen.queryByRole('heading', { name: t.teachers.rates })).toBeNull();
  });

  it('«الإجازات» tab: the time off list on its own (UX-R2-74)', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.availability.timeOff }));
    expect(await screen.findByText(`${t.availability.reason}: سفر`)).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.availability.title })).toBeNull();
  });

  it('keeps one filled primary on screen (حفظ المواعيد); editing is secondary', async () => {
    renderPage();
    await screen.findByRole('table', { name: t.availability.title });
    const primaries = [...document.querySelectorAll('button')].filter((b) =>
      b.className.includes('bg-primary '),
    );
    expect(primaries.map((b) => b.textContent)).toEqual([t.availability.save]);
    fireEvent.click(screen.getByRole('button', { name: t.teachers.edit }));
    expect(screen.getByRole('dialog', { name: t.teachers.edit })).toBeTruthy();
  });

  it('«الطلاب» tab: her students from the students list API, teacher fixed (R-TCH-03)', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabStudents }));
    const panel = screen.getByRole('tabpanel', { name: t.teachers.tabStudents });
    expect(within(panel).getByRole('heading', { name: t.teachers.studentsTitle })).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/students/status-counts?teacher=t1',
    });
  });

  it('links to «مستحقات المعلم» for this teacher', async () => {
    renderPage();
    const link = await screen.findByRole('link', { name: t.earnings.title });
    expect(link.getAttribute('href')).toBe('/admin/teachers/t1/earnings');
  });
});
