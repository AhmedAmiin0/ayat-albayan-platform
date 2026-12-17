import { declineLine } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { lesson } from '@ab/web-kit/portal/portal.fixtures';
import { DeclinePanel } from './DeclinePanel';

const A = t.portal.actions;
const lessonOf = (counts: boolean) =>
  lesson({ status: 'scheduled', family: { group: false, counts, request: null } });

function show({ busy = false, counts = false } = {}) {
  const onDecline = vi.fn();
  const onBack = vi.fn();
  const l = lessonOf(counts);
  render(<DeclinePanel lesson={l} busy={busy} onDecline={onDecline} onBack={onBack} />);
  return { onDecline, onBack, l };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('DeclinePanel: the excuse with its optional reason', () => {
  it('says whether the lesson counts against the package', () => {
    const { l } = show({ counts: true });
    expect(screen.getByText(A.declineTitle)).toBeTruthy();
    expect(screen.getByText(A[declineLine(l)])).toBeTruthy();
  });

  it('sends the trimmed reason', () => {
    const { onDecline } = show();
    fireEvent.change(screen.getByLabelText(A.reasonLabel), { target: { value: '  سفر  ' } });
    fireEvent.click(button(A.declineConfirm));
    expect(onDecline).toHaveBeenCalledWith('سفر');
  });

  it('an empty reason is sent as empty', () => {
    const { onDecline } = show();
    fireEvent.click(button(A.declineConfirm));
    expect(onDecline).toHaveBeenCalledWith('');
  });

  it('cannot send twice while busy; back goes back', () => {
    const { onDecline, onBack } = show({ busy: true });
    expect(button(A.declineConfirm)).toHaveProperty('disabled', true);
    fireEvent.click(button(A.declineConfirm));
    expect(onDecline).not.toHaveBeenCalled();
    fireEvent.click(button(A.back));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
