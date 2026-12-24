import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DayTimeRow } from './DayTimeRow';
import type { DayTimeRowProps } from './DayTimeRow.types';

const row = (over: Partial<DayTimeRowProps> = {}): DayTimeRowProps => ({
  label: 'موعد يوم الأحد',
  title: 'الأحد',
  status: { text: t.courseDays.status.none, tone: 'act' },
  open: true,
  onOpen: vi.fn(),
  part: 'afternoon',
  partOptions: [
    { value: 'morning', label: 'صباحًا', count: 0 },
    { value: 'afternoon', label: 'ظهرًا', count: 2 },
  ],
  onPart: vi.fn(),
  name: 'sun',
  options: [
    { value: '13:00', label: '1:00 م' },
    { value: '13:30', label: '1:30 م', detail: 'محجوز في أسبوعين', tone: 'act', disabled: true },
  ],
  time: null,
  onTime: vi.fn(),
  blockedNote: null,
  clocks: [],
  ...over,
});

describe('DayTimeRow: one day and its time', () => {
  it('closed: the day, its status and an Edit button; no times', () => {
    const onOpen = vi.fn();
    render(<DayTimeRow {...row({ open: false, onOpen })} />);
    const region = screen.getByRole('region', { name: 'موعد يوم الأحد' });
    expect(within(region).getByText(t.courseDays.status.none)).toBeTruthy();
    expect(within(region).queryAllByRole('radio')).toHaveLength(0);
    const edit = within(region).getByRole('button', { name: t.common.edit });
    expect(edit.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(edit);
    expect(onOpen).toHaveBeenCalled();
  });

  it('open: the parts with their counts, the open part pressed, its times one radio group', () => {
    const p = row();
    render(<DayTimeRow {...p} />);
    const done = screen.getByRole('button', { name: t.lessonTimes.ok });
    expect(done.getAttribute('aria-expanded')).toBe('true');
    const parts = screen.getByRole('group', { name: 'موعد يوم الأحد' });
    const afternoon = within(parts).getByRole('button', { name: /ظهرًا/ });
    expect(afternoon.getAttribute('aria-pressed')).toBe('true');
    expect(afternoon.textContent).toContain('2');
    fireEvent.click(within(parts).getByRole('button', { name: /صباحًا/ }));
    expect(p.onPart).toHaveBeenCalledWith('morning');
    fireEvent.click(screen.getByRole('radio', { name: '1:00 م' }));
    expect(p.onTime).toHaveBeenCalledWith('13:00');
  });

  it('a busy time sales cannot keep: disabled, its reason as text tied to the group', () => {
    render(<DayTimeRow {...row({ blockedNote: t.courseDays.status.blocked })} />);
    const busy = screen.getByRole('radio', { name: '1:30 م محجوز في أسبوعين' });
    expect(busy.hasAttribute('disabled')).toBe(true);
    const group = screen.getByRole('group', { name: 'ظهرًا' });
    const note = document.getElementById(group.getAttribute('aria-describedby') ?? '');
    expect(note?.textContent).toBe(t.courseDays.status.blocked);
  });

  it('the status tone is said in words and only repeated by colour; other clocks beside', () => {
    const status = { text: 'محجوز في أسبوع واحد', tone: 'bad' as const };
    render(<DayTimeRow {...row({ status, clocks: ['عند المعلم/ة 2:00 م'] })} />);
    expect(screen.getByText('محجوز في أسبوع واحد').className).toMatch(/text-danger/);
    expect(screen.getByText('عند المعلم/ة 2:00 م')).toBeTruthy();
  });
});
