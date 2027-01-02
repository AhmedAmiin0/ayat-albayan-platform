import { usePermissions } from '@ab/web-kit';

/** Whoever may book decides what a place costs; nobody else reads it. */
export const useFreePlaceMark = (): boolean => usePermissions().can('booking.write');
