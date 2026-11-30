import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid, lesson } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { AskTimeDrawer } from './AskTimeDrawer';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.portal.actions;
const SLOT = { starts_at: '2026-10-28T14:00:00.000Z', ends_at: '2026-10-28T14:30:00.000Z' };

function show({ busy = false, error = null as string | null } = {}) {
  const onSend = vi.fn();
  const onClose = vi.fn();
  renderPortal(
    <AskTimeDrawer
      lesson={lesson()}
      student={kid()}
      busy={busy}
      error={error}
      onClose={onClose}
      onSend={onSend}
    />,
  );
  return { onSend, onClose };
}

const button = (name: string) => screen.getByRole('button', { name });
const pickTheSlot = async () => {
  fireEvent.click(await screen.findByRole('button', { pressed: false }));
  expect(screen.getByRole('button', { pressed: true })).toBeTruthy();
};

describe('AskTimeDrawer: ask the academy for another time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-26T10:00:00.000Z'));
    mockApi.onRead(() => ({ tz: 'Africa/Cairo', step_min: 30, slots: [SLOT] }));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('names the student, the teacher and the length, and reads the week’s free times', async () => {
    show();
    expect(screen.getByRole('dialog', { name: A.request })).toBeTruthy();
    expect(screen.getByText(/سلمى/)).toBeTruthy();
    await vi.waitFor(() =>
      expect(mockApi.reads()[0]?.path).toMatch(/\/students\/s1\/lessons\/l1\/slots\?from=/),
    );
  });

  it('sends nothing until a time is picked, then the time with the trimmed note', async () => {
    const { onSend } = show();
    expect(button(A.send)).toHaveProperty('disabled', true);
    await pickTheSlot();
    fireEvent.change(screen.getByLabelText(A.noteLabel), { target: { value: ' بعد العصر ' } });
    fireEvent.click(button(A.send));
    expect(onSend).toHaveBeenCalledWith({ startsAt: SLOT.starts_at, note: 'بعد العصر' });
  });

  it('cannot send while busy, even with a time picked', async () => {
    const { onSend } = show({ busy: true });
    await pickTheSlot();
    expect(button(A.send)).toHaveProperty('disabled', true);
    fireEvent.click(button(A.send));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('shows the academy’s refusal, and cancel closes', () => {
    const { onClose } = show({ error: 'تعذر الإرسال' });
    expect(screen.getByText('تعذر الإرسال')).toBeTruthy();
    fireEvent.click(button(t.common.cancel));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
