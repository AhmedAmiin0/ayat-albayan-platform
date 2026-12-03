const INVOICE_ERRORS = new Set([
  'invoice_required',
  'invoice_type',
  'invoice_too_large',
  'invoice_path',
  'invoice_message',
  'media_expired',
]);

/** What a refused booking sends the user back to fix. */
export function refusalOf(code: string | null) {
  return { past: code === 'date_in_past', backToInvoice: INVOICE_ERRORS.has(code ?? '') };
}

/** A course's series check failed or found clashes: no submit until the slots change. */
export function seriesBlocked(
  course: boolean,
  check: { isError: boolean; data: unknown },
  clean: boolean,
) {
  return course && (check.isError || (check.data !== undefined && !clean));
}

/** Which blocks the review shows once a booking was tried. */
export function reviewBlocks(at: {
  isError: boolean;
  conflicts: boolean;
  duplicates: boolean;
  course: boolean;
  blocked: boolean;
}) {
  return {
    showError: at.isError && !at.duplicates,
    showCourseCheck: at.course && !at.conflicts,
    showSubmit: !at.conflicts && !at.duplicates && !at.blocked,
  };
}
