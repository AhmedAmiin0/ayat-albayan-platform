import { anyPushKindSchema, type AnyPushKind } from '@ab/catalog';
import { z } from 'zod';

/**
 * RFC 8030 §5.3: a push service may hold a `normal` push back while the phone sleeps. A chat
 * message (docs/31 §2) goes `high`, so it reaches a browser as soon as it reaches the apps.
 */
const URGENCY = z
  .partialRecord(anyPushKindSchema, z.enum(['high']))
  .readonly()
  .decode({ channel_message: 'high' });

export const webUrgency = (kind: AnyPushKind): 'high' | 'normal' => URGENCY[kind] ?? 'normal';
