import { openPackageConflict, openPackageOverlap } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { overlapMessage } from './overlap-message';

export interface AlertParts {
  message: string;
  /** The open package a duplicate names. */
  openId: string | null;
  /** The unpaid package that can be cancelled to make room. */
  cancelId: string | null;
  /** The first allowed day of an overlap. */
  from: string | null;
}

/** What a failed save shows: its message and which of the ways out apply. */
export function alertParts(error: unknown, text: string): AlertParts {
  const overlap = openPackageOverlap(error);
  const duplicate = openPackageConflict(error);
  const plain: AlertParts = { message: text, openId: null, cancelId: null, from: null };
  const overlapParts = (o: NonNullable<typeof overlap>): AlertParts => ({
    ...plain,
    message: overlapMessage(o),
    cancelId: o.status === 'unpaid' ? (o.id ?? null) : null,
    from: o.from,
  });
  const duplicateParts = (id: string): AlertParts => ({
    ...plain,
    message: t.openPackage.duplicate,
    openId: id,
    cancelId: id,
  });
  const parts = {
    overlap: overlap && overlapParts(overlap),
    duplicate: duplicate !== null ? duplicateParts(duplicate) : null,
  };
  return parts.overlap ?? parts.duplicate ?? plain;
}
