import type { HeldPaper } from '../../paper-state';
import type { PaperKindRule, PaperOwner } from '../papers-chip.types';

export const clock = { now: new Date('2026-12-22T09:00:00Z'), tz: 'Asia/Riyadh' };
export const kind = (id: string, patch: Partial<PaperKindRule> = {}): PaperKindRule => ({
  id,
  key: null,
  name_ar: id,
  name_en: null,
  audience: 'everyone',
  required: true,
  remind_days: [60, 30],
  active: true,
  ...patch,
});
export const paper = (kind_id: string, valid_until: string | null = null): HeldPaper => ({
  kind_id,
  contract_id: null,
  valid_until,
  accepted_at: '2026-01-04T08:00:00.000Z',
});
export const waiting = (kind_id: string): HeldPaper => ({ ...paper(kind_id), accepted_at: null });
export const office: PaperOwner = { is_teacher: false, lives_abroad: false, ended_on: null };
export const teacher: PaperOwner = { ...office, is_teacher: true };
export const abroad: PaperOwner = { ...office, lives_abroad: true };
export const named = (name_ar: string) => ({ name_ar, name_en: null });
