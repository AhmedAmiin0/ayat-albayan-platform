import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { TeacherDetailPage, type TeacherTab } from '@/features/people/teachers/detail/TeacherDetailPage';
import type { Teacher } from '@ab/shared';
import { teacherFixture, timeOffFixture } from '@ab/shared/testing';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('@/features/reporting/dashboard/link-mock')).Link }));
const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({ ...(await importOriginal<object>()), apiFetch }));

const FATMA: Teacher = teacherFixture({
  id: 't1',
  display_name_ar: 'فاطمة الزهراء',
  display_name_en: 'Fatma',
  gender: 'female',
  programs: ['quran'],
  phone_e164: '+201066123049',
  meeting_link: 'https://meet.google.com/xqa-ngdu-fpe',
  meeting_mode: null,
  platform_classroom: false,
  status: 'active',
  tz: 'Africa/Cairo',
  rate_30: 60,
  rate_45: 85,
  rate_60: null,
  rate_90: null,
  max_students: 12,
});
const RESPONSES: Record<string, unknown> = {
  '/teachers/t1': FATMA,
  '/teachers/t1/availability': [{ id: 'a1', weekday: 6, start_time: '15:00', end_time: '18:00', tz: 'Africa/Cairo' }],
  '/teachers/t1/time-off': [timeOffFixture({ reason: 'سفر' })],
};

/** The route keeps the tab in ?tab=; here it is local state. */
function Harness() {
  const [tab, setTab] = useState<TeacherTab>('availability');
  return <TeacherDetailPage teacherId="t1" tab={tab} onTab={setTab} />;
}

function renderPage() {
  apiFetch.mockImplementation((path: string) => Promise.resolve(RESPONSES[path]));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness />
    </QueryClientProvider>,
  );
}

describe('TeacherDetailPage (R-TCH-01, R-TCH-02, docs/07 §8)', () => {
  it('heads the profile with the name cartouche, status chip and the meta line', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'فاطمة الزهراء' })).toBeTruthy();
    const chip = screen.getByText(t.enums.teacherStatus.active).parentElement;
    expect(chip?.querySelector('[data-glyph="fill"]')).toBeTruthy();
    expect(screen.getByText(`${t.teachers.genderLabel.female}${t.common.listSeparator}${t.enums.program.quran}`)).toBeTruthy();
    expect(screen.getAllByText('+20 10 6612 3049')[0]?.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('link', { name: 'meet.google.com/xqa-ngdu-fpe' }).getAttribute('href')).toBe(FATMA.meeting_link);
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

  it('«البيانات» tab: the rates sit with the facts, in Western digits (UX-R2-74)', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const rates = (await screen.findByRole('heading', { name: t.teachers.rates })).parentElement;
    if (!rates) throw new Error('rates missing');
    expect(within(rates).getByRole('rowheader', { name: t.teachers.rate30 })).toBeTruthy();
    expect(within(rates).getByText('85')).toBeTruthy();
    expect(within(rates).queryByText(t.teachers.rate60)).toBeNull();
  });

  it('keeps one filled primary on screen (حفظ المواعيد); editing is secondary', async () => {
    renderPage();
    await screen.findByRole('table', { name: t.availability.title });
    const primaries = [...document.querySelectorAll('button')].filter((b) => b.className.includes('bg-primary '));
    expect(primaries.map((b) => b.textContent)).toEqual([t.availability.save]);
    fireEvent.click(screen.getByRole('button', { name: t.teachers.edit }));
    expect(screen.getByRole('dialog', { name: t.teachers.edit })).toBeTruthy();
  });

  it('«البيانات» tab lists the record, LTR values isolated', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const panel = screen.getByRole('tabpanel', { name: t.teachers.tabData });
    expect(within(panel).getByText('Africa/Cairo').getAttribute('dir')).toBe('ltr');
    expect(within(panel).getByText('Fatma')).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.availability.title })).toBeNull();
  });

  it('«البيانات» shows the meeting mode: the academy default with what it resolves to, or the chosen one', async () => {
    RESPONSES['/teachers/t1'] = { ...FATMA, platform_classroom: true };
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const row = screen.getByText(t.teachers.meetingMode).parentElement;
    expect(row?.textContent).toContain(`${t.teachers.meetingModeOption.academy} ${t.teachers.meetingModeResolves.platform}`);
    RESPONSES['/teachers/t1'] = FATMA;
  });

  it('«البيانات»: a teacher set to the fixed link reads that option', async () => {
    RESPONSES['/teachers/t1'] = { ...FATMA, meeting_mode: 'static', platform_classroom: false };
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    expect(screen.getByText(t.teachers.meetingMode).nextElementSibling?.textContent).toBe(
      t.teachers.meetingModeOption.static,
    );
    RESPONSES['/teachers/t1'] = FATMA;
  });

  it('«الطلاب» tab: her students from the students list API, teacher fixed (R-TCH-03)', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabStudents }));
    const panel = screen.getByRole('tabpanel', { name: t.teachers.tabStudents });
    expect(within(panel).getByRole('heading', { name: t.teachers.studentsTitle })).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/students/status-counts?teacher=t1');
  });

  it('links to «مستحقات المعلم» for this teacher', async () => {
    renderPage();
    const link = await screen.findByRole('link', { name: t.earnings.title });
    expect(link.getAttribute('href')).toBe('/admin/teachers/t1/earnings');
  });
});
