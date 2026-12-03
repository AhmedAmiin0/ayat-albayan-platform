import { dateText } from '@ab/time';
import type { ActivityView } from '@ab/shared';
import type { StatusStyle } from '@ab/money';
import type { ClockCycle } from '@ab/time';
import { clockIn, dateWithClock } from '@/core/lib/clock';
import { t, locale, isolate } from '@ab/mobile-kit';
import { z } from 'zod';

const labelsSchema = z.record(z.string(), z.unknown());

// The log's times read in the viewer's zone (docs/34), 12 or 24 h as they chose, Western digits.

export function formatAt(iso: string, cycle: ClockCycle, tz: string): string {
  const day = dateText(new Date(iso), { tz, locale }, { dateStyle: 'medium' });
  return dateWithClock(day, clockIn(new Date(iso), tz, cycle));
}

const lookup = (dict: object, key: string): string | undefined =>
  (dict as Record<string, string | undefined>)[key];

function exactLabel(group: string, verb: string): string | undefined {
  const labels = labelsSchema.safeParse(Reflect.get(t.activity.actions, group)).data;
  return z.string().safeParse(labels?.[verb]).data;
}

function pairLabel(verb: string, entity: string | null): string | undefined {
  const verbLabel = lookup(t.activity.verbs, verb);
  const entityLabel = entity ? lookup(t.activity.entities, entity) : undefined;
  return verbLabel && entityLabel ? `${verbLabel} ${entityLabel}` : undefined;
}

/** An action key ('expenses.create') → its label; else «verb + entity»; else the raw key. */
export function actionLabel(action: string, entity: string | null): string {
  const [group = '', verb = ''] = action.split('.');
  return exactLabel(group, verb) || pairLabel(verb, entity) || action;
}

export const roleLabel = (role: string): string => lookup(t.activity.roles, role) ?? role;
export const entityLabel = (entity: string): string =>
  lookup(t.activity.entities, entity) ?? entity;

export const resultStyle = (status: number): StatusStyle =>
  status >= 400 ? { tone: 'bad', glyph: 'struck' } : { tone: 'ok', glyph: 'fill' };

export const resultLabel = (status: number): string =>
  status >= 400 ? t.activity.error.replace('{status}', String(status)) : t.activity.ok;

export function actorLine(row: Pick<ActivityView, 'actor_name' | 'actor_role'>): string {
  return `${row.actor_name ? isolate(row.actor_name) : t.activity.unknownUser} · ${roleLabel(row.actor_role)}`;
}

export function metaLine(row: Pick<ActivityView, 'entity' | 'at'>, cycle: ClockCycle, tz: string): string {
  return [row.entity ? entityLabel(row.entity) : null, formatAt(row.at, cycle, tz)]
    .filter((p): p is string => p !== null)
    .join(' · ');
}
