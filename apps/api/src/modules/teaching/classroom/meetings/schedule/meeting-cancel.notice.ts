import type { AuthUser } from '@/common/auth/verify-token';
import { ar } from '@/common/infra/i18n/server-text';
import type { MeetingRow } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import type { InvitePolicy } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.policy';
import {
  cancelDedupKey,
  cancellationText,
  inviteeWhen,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invite.text';
import type { StoredInvitee } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';
import type { MeetingScheduleDeps } from './meeting-schedule.deps';
import { familyMayHear } from './meeting-schedule.rules';

const HOUR_MS = 3_600_000;

interface CancelNotice {
  deps: MeetingScheduleDeps;
  row: MeetingRow;
  user: AuthUser;
  now: Date;
}

interface InviteeNotice extends CancelNotice {
  invitee: StoredInvitee;
  delivered: ReadonlySet<string>;
  policy: InvitePolicy;
}

/** Tells every invitee still on the list; true when a family chat text was queued. */
export async function tellCancelled(c: CancelNotice): Promise<boolean> {
  const delivered = await c.deps.invitees.deliveredPhones(c.row.id);
  const policy = await c.deps.resolver.policy(c.user);
  const all = await c.deps.invitees.forMeeting(c.row.id);
  let queued = false;
  for (const invitee of all.filter((i) => i.status !== 'cancelled')) {
    queued = (await tellInvitee({ ...c, invitee, delivered, policy })) || queued;
  }
  return queued;
}

async function tellInvitee(n: InviteeNotice): Promise<boolean> {
  if (n.invitee.kind === 'staff') return tellStaff(n);
  return familyMayHear(n.invitee, n.delivered, n.policy) ? tellFamily(n) : false;
}

async function tellStaff({ deps, row, invitee }: InviteeNotice): Promise<boolean> {
  const title = ar.meetingInvites.push.cancelled;
  await deps.sender.staff({ meeting: row, invitee, subject: `cancel:${row.id}`, title });
  return false;
}

/** The cancellation chat text, only inside an open window; a closed one sends nothing. */
async function tellFamily(n: InviteeNotice): Promise<boolean> {
  const { deps, row, invitee, user, policy, now } = n;
  const phone = invitee.phone_e164 ?? '';
  const body = cancellationText({ title: row.title, when: inviteeWhen(row.starts_at, invitee) });
  const out = await deps.sender.chat({
    phone,
    body,
    dedupKey: cancelDedupKey(row.id, phone),
    actorId: user.id,
    teacherId: policy.teacherId,
    expiresAt: new Date(now.getTime() + HOUR_MS).toISOString(),
    now,
  });
  return out.status === 'sent';
}
