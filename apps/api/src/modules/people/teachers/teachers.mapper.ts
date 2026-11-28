import { searchDigits } from '@ab/core';
import { orFilterTerm } from '@/common/db/or-filter';

/**
 * GET /teachers?search (R-TCH-01): phone digits (searchDigits), else the Arabic or English name.
 */
export function teacherSearchFilter(term: string): string | null {
  const digits = searchDigits(term);
  if (digits) return `phone_e164.ilike.*${digits}*`;
  const safe = orFilterTerm(term);
  return safe ? `display_name_ar.ilike.*${safe}*,display_name_en.ilike.*${safe}*` : null;
}
