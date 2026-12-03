import type { ChannelMessageView } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';

export const c = t.studentChannel;

/** Mine uses my name too, since replying to "you" reads wrong. */
export const writer = (m: ChannelMessageView): string => m.sender_name || c.roles[m.sender_role];
