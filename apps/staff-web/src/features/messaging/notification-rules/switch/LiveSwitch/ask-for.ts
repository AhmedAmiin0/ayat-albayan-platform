import type { NotificationEntryView } from '@ab/shared';
import { isFamilyFacing } from '@/features/messaging/notification-rules/rule-text';
import type { Asking } from './LiveSwitch.types';

/** A switch press asks first: family ON says whom it reaches; essential OFF is typed; family OFF
 * is a plain dialog. */
export function askFor(
  entry: Pick<NotificationEntryView, 'audience' | 'essential'>,
  on: boolean,
): Asking {
  if (!on && entry.essential) return 'essential-off';
  if (!isFamilyFacing(entry)) return null;
  return on ? 'family-on' : 'family-off';
}
