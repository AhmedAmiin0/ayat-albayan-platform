import { normalizePhone } from './phone';

/** Meta's display number («+966 55 123 4567», sometimes without the +) as E.164, or null. */
export function displayE164(display: string | null): string | null {
  if (!display) return null;
  const digits = display.replace(/[^0-9]/g, '');
  const result = normalizePhone(`+${digits}`);
  return result.ok ? result.e164 : null;
}
