import type { StatusStyle } from '@ab/money';
import { dateText } from '@ab/time';
import type { Clock } from '@ab/web-kit';
import { clockWithSeconds, t, locale } from '@ab/web-kit';

// DB times are UTC, shown in the viewer's zone (docs/34) and chosen 12/24 h, Western digits.

const JOIN = locale === 'ar' ? '، ' : ', ';

/** The time in `clock.tz` (the viewer's zone, from useViewerTz()), with its date. */
export function formatAt(iso: string, clock: Clock & { tz: string }): string {
  const at = new Date(iso);
  const day = dateText(at, { tz: clock.tz, locale }, { dateStyle: 'medium' });
  return `${day}${JOIN}${clockWithSeconds(at, clock)}`;
}

type Dict = Record<string, string | undefined>;
const lookup = (dict: object, key: string): string | undefined => (dict as Dict)[key];

/** An action key ('expenses.create') → its label; else «verb + entity»; else the raw key. */
export function actionLabel(action: string, entity: string | null): string {
  const [group = '', verb = ''] = action.split('.');
  const groupLabels: unknown = Reflect.get(t.activity.actions, group);
  const exact = groupLabels && typeof groupLabels === 'object' ? lookup(groupLabels, verb) : undefined;
  if (exact) return exact;
  const verbLabel = lookup(t.activity.verbs, verb);
  const entityLabel = entity ? lookup(t.activity.entities, entity) : undefined;
  return verbLabel && entityLabel ? `${verbLabel} ${entityLabel}` : action;
}

export const roleLabel = (role: string): string => lookup(t.activity.roles, role) ?? role;

export const entityLabel = (entity: string): string =>
  lookup(t.activity.entities, entity) ?? entity;

/** The first half of an action key, as the filter names it: «papers», not one line's words. */
export const actionGroupLabel = (group: string): string =>
  lookup(t.activity.groups, group) ?? entityLabel(group);

const failed = (status: number): boolean => status >= 400;

export const resultStyle = (status: number): StatusStyle =>
  failed(status) ? { tone: 'bad', glyph: 'struck' } : { tone: 'ok', glyph: 'fill' };

export const resultLabel = (status: number): string =>
  failed(status) ? t.activity.error.replace('{status}', String(status)) : t.activity.ok;

/** How long a failed request took; a successful one shows none (developer data, UX-R2-97). */
export const durationText = (row: { status: number; duration_ms: number }): string | null =>
  failed(row.status) ? t.activity.ms.replace('{n}', String(row.duration_ms)) : null;

/** Profile routes the log can link to; other entities show as text. */
export type EntityLink =
  | { to: '/admin/students/$studentId'; params: { studentId: string } }
  | { to: '/admin/teachers/$teacherId'; params: { teacherId: string } };

export function entityLink(entity: string | null, id: string | null): EntityLink | null {
  if (!id) return null;
  if (entity === 'students') return { to: '/admin/students/$studentId', params: { studentId: id } };
  if (entity === 'teachers') return { to: '/admin/teachers/$teacherId', params: { teacherId: id } };
  return null;
}
