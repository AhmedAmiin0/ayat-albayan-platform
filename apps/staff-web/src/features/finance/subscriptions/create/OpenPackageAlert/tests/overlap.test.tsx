import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { OpenPackageAlert } from '@/features/finance/subscriptions/create/OpenPackageAlert';
import { dateLabel } from '@/features/teaching/schedule';

const ID = '5b000000-0000-4000-8000-000000000001';
const overlap = (body: object) =>
  new ApiError(400, { code: 'renewal_overlaps_current', message: 'x', ...body });
const noAction = () => null;

function show(error: unknown, handlers: { start?: () => void; cancel?: () => void } = {}) {
  const onStartFrom = vi.fn(handlers.start);
  const onCancelUnpaid = vi.fn(handlers.cancel);
  render(
    <OpenPackageAlert
      error={error}
      text="تعذّر"
      action={noAction}
      onStartFrom={onStartFrom}
      onCancelUnpaid={onCancelUnpaid}
    />,
  );
  return { onStartFrom, onCancelUnpaid };
}

describe('OpenPackageAlert: renewal_overlaps_current', () => {
  it('an unpaid package: says until and from, offers cancelling it and starting from the day', () => {
    const { onStartFrom, onCancelUnpaid } = show(
      overlap({ from: '2026-12-20', id: ID, status: 'unpaid', until: '2026-12-19' }),
    );
    const text = t.openPackage.overlapUnpaid
      .replace('{until}', dateLabel('2026-12-19'))
      .replace('{from}', dateLabel('2026-12-20'));
    expect(screen.getByRole('alert').textContent).toContain(text);
    fireEvent.click(screen.getByRole('button', { name: t.openPackage.cancelUnpaid }));
    expect(onCancelUnpaid).toHaveBeenCalledWith(ID);
    const start = t.openPackage.startFrom.replace('{from}', dateLabel('2026-12-20'));
    fireEvent.click(screen.getByRole('button', { name: start }));
    expect(onStartFrom).toHaveBeenCalledWith('2026-12-20');
  });

  it('a running package: says until, no cancel, starts from the day', () => {
    const { onStartFrom } = show(
      overlap({ from: '2026-12-20', id: ID, status: 'active', until: '2026-12-19' }),
    );
    const text = t.openPackage.overlap
      .replace('{until}', dateLabel('2026-12-19'))
      .replace('{from}', dateLabel('2026-12-20'));
    expect(screen.getByRole('alert').textContent).toContain(text);
    expect(screen.queryByRole('button', { name: t.openPackage.cancelUnpaid })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', {
        name: t.openPackage.startFrom.replace('{from}', dateLabel('2026-12-20')),
      }),
    );
    expect(onStartFrom).toHaveBeenCalledWith('2026-12-20');
  });

  it('only the first allowed day: the short message and the start action', () => {
    show(overlap({ from: '2026-12-20' }));
    const text = t.openPackage.overlapFrom.replace('{from}', dateLabel('2026-12-20'));
    expect(screen.getByRole('alert').textContent).toContain(text);
    expect(screen.queryByRole('button', { name: t.openPackage.cancelUnpaid })).toBeNull();
  });

  it('an unpaid package without the day it ends reads as a running one', () => {
    show(overlap({ from: '2026-12-20', id: ID, status: 'unpaid' }));
    const text = t.openPackage.overlapFrom.replace('{from}', dateLabel('2026-12-20'));
    expect(screen.getByRole('alert').textContent).toContain(text);
  });

  it('a duplicate also offers cancelling the unpaid twin', () => {
    const { onCancelUnpaid } = show(
      new ApiError(409, { code: 'duplicate_open_package', message: 'x', id: ID }),
    );
    expect(screen.getByRole('alert').textContent).toContain(t.openPackage.duplicate);
    fireEvent.click(screen.getByRole('button', { name: t.openPackage.cancelUnpaid }));
    expect(onCancelUnpaid).toHaveBeenCalledWith(ID);
  });
});
