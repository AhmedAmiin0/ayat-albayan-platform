import { AWAITING_REPLY, sessionWindowOpen } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { z } from 'zod';
import {
  overlayNumbers,
  type OverlayNumber,
} from '@/common/configuration/integrations/numbers-overlay';
import { httpError } from '@/common/http/errors';
import { lineEnvs, loadEnv, type WhatsappEnv } from '@/config/env/env';
import { onGraph, windowless } from '@/modules/messaging/whatsapp';
import type { ThreadRow } from '@/modules/messaging/inbox/threads/threads.mapper';
import { pickNumber } from './send-number';
import type { ChatNumber, LineAt, SendFromLine } from './send-line.types';

interface PinnedAt extends LineAt {
  pinned: ChatNumber;
}

/** The chosen number as it sends now: its stamp, its driver and whether its window is open. */
interface PinnedRoute {
  from: SendFromLine;
  env: WhatsappEnv;
  open: (thread: ThreadRow, at: PinnedAt) => Promise<boolean>;
}

/** pickNumber found an open window on the number (else it answers a code). */
const pickedNumber = z.object({ number_id: z.string() });

const LINE_INBOUND: Record<WaLine, (t: ThreadRow) => string | null> = {
  chat: (t) => t.last_chat_inbound_at,
  notifications: (t) => t.last_notifications_inbound_at,
};

/** Module mode: the number's own window (pickNumber over it alone), its own credentials. */
function moduleRoute(numbers: readonly OverlayNumber[], pinned: ChatNumber): PinnedRoute | null {
  const n = numbers.find((x) => x.id === pinned.id && x.enabled);
  if (!n?.env) return null;
  const only = [n];
  return {
    from: { line: pinned.purpose, number_id: n.id },
    env: n.env,
    open: async (_thread, at) => {
      const picked = pickNumber({ rows: await at.windows(), numbers: only, now: at.now });
      return pickedNumber.safeParse(picked).success;
    },
  };
}

/** Legacy comms: the number's purpose line; a single line queues no line key (docs/12 §13.2). */
function legacyRoute(pinned: ChatNumber): PinnedRoute | null {
  const lines = lineEnvs(loadEnv());
  const env = lines[pinned.purpose];
  if (!env) return null;
  const inbound = LINE_INBOUND[pinned.purpose];
  return {
    from: lines.chat ? { line: pinned.purpose } : {},
    env,
    open: (thread, at) => Promise.resolve(sessionWindowOpen(inbound(thread), at.now)),
  };
}

function routeOf(pinned: ChatNumber): PinnedRoute | null {
  const numbers = overlayNumbers();
  return numbers === null ? legacyRoute(pinned) : moduleRoute(numbers, pinned);
}

/**
 * A teacher's send from teacher_chat_number_id (docs/71 Part 2): free while the family's window
 * on that number is open (or on a windowless line); after it, on a Graph driver, held behind the
 * reopen template (AWAITING_REPLY) like any staff text; a crm line or no thread is 409
 * session_closed. null: the number cannot send now, so the usual pick decides.
 */
export async function pinnedLine(
  thread: ThreadRow | null,
  at: PinnedAt,
): Promise<SendFromLine | null> {
  const route = routeOf(at.pinned);
  if (!route) return null;
  if (!thread) throw httpError(409, 'session_closed');
  const free = windowless(route.env) || (await route.open(thread, at));
  if (free) return route.from;
  if (!onGraph(route.env)) throw httpError(409, 'session_closed');
  return { ...route.from, error_code: AWAITING_REPLY };
}
