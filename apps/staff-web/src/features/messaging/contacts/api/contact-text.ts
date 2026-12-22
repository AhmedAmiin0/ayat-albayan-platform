import { LEAD_STATUSES, STUDENT_STATUSES } from '@ab/catalog';
import { formatPhone } from '@ab/core';
import type { CrmContactRow, CrmContactStage, CrmHandle } from '@ab/shared';
import { t } from '@ab/web-kit';

/** Every stage with today's words: a lead's status, or a family's student status. */
export const STAGE_OPTIONS: readonly { value: CrmContactStage; label: string }[] = [
  ...LEAD_STATUSES.map((s) => ({ value: `lead:${s}` as const, label: t.enums.leadStatus[s] })),
  ...STUDENT_STATUSES.map((s) => ({
    value: `student:${s}` as const,
    label: t.enums.studentStatus[s],
  })),
];

export const stageLabel = (stage: CrmContactStage | null): string =>
  STAGE_OPTIONS.find((o) => o.value === stage)?.label ?? '';

/** The board's list mask: the calling code and the last four digits only. */
export function maskPhone(e164: string): string {
  const code = formatPhone(e164).split(' ')[0] ?? '';
  return `${code} ••• ${e164.slice(-4)}`;
}

export const handleText = (h: CrmHandle): string => `@${h.handle}`;

export const contactName = (row: Pick<CrmContactRow, 'name'>): string =>
  row.name ?? t.crm.contacts.common.unnamed;

/** The line under the name: a masked number, else a handle, else 'no number yet'. */
export function contactLine(row: CrmContactRow): string {
  const phone = row.phones[0];
  const handle = row.handles[0];
  const first = phone === undefined ? undefined : maskPhone(phone);
  const reach = first ?? (handle === undefined ? undefined : handleText(handle));
  const parts = [reach ?? t.crm.contacts.web.list.noNumber, row.student_code];
  return parts.filter((p) => p !== null).join(' · ');
}

/** A tag's chip on its avatar tone (styles/avatar-tones.css): one of six, AA in both themes. */
export const toneStyle = (color: number) => ({ backgroundColor: `var(--avatar-${color + 1})` });
