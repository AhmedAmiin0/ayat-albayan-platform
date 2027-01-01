import { notificationEntry, type NotificationKey } from '@ab/shared';
import { unlistedPushKindSchema, type AnyPushKind } from '@ab/catalog';
import type { RulesSnapshot } from '@/modules/messaging/notification-rules/store/rules.reader';
import { ruleOf } from '@/common/rules/rule-of';

/** Where a notification goes: its row (push_notifications), and the browser / app push. */
export interface PushRoute {
  /** The row: shown in the bell, and the push's duplicate check. */
  bell: boolean;
  push: boolean;
}

const UNLISTED: ReadonlySet<string> = new Set(unlistedPushKindSchema.options);

/**
 * The row's notification rule (docs/23 §2c): off → nothing at all; on without 'push' among its
 * channels → the bell row only. Rules unreadable (null snapshot): the bell row still (an alert is never
 * lost), no device push; a locked row (reminder_failed) keeps both.
 */
function routeByRule(snap: RulesSnapshot | null, kind: AnyPushKind): PushRoute {
  const key: NotificationKey = kind;
  if (!snap) return { bell: true, push: notificationEntry(key).locked };
  const rule = ruleOf(snap, key);
  if (!rule.enabled) return { bell: false, push: false };
  return { bell: true, push: rule.channels.includes('push') };
}

/**
 * A kind no bell lists has no row without its push: nobody would see it, and it would take the
 * duplicate key of the push that a later event could still send. Pure.
 */
export function pushRoute(snap: RulesSnapshot | null, kind: AnyPushKind): PushRoute {
  const route = routeByRule(snap, kind);
  return UNLISTED.has(kind) ? { ...route, bell: route.push } : route;
}
