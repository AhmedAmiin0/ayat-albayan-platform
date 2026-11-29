import { fillSlots, userLook, visitOf } from '@ab/client-core';
import type { ShortLinkDetail, ShortLinkUser } from '@ab/shared';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { SendChip } from '@/features/platform/short-links/shared/LinkChips';
import { PersonLine } from '@/features/platform/short-links/shared/PersonLine';
import { useLinkDates } from '@/features/platform/short-links/shared/use-link-dates';
import { LinkTable } from '@/features/platform/short-links/shared/LinkTable';

const D = t.shortLinks.detail;
const SEND_ERRORS: Readonly<Record<string, string>> = {
  template_not_approved: D.sendErrors.template_not_approved,
  no_phone: D.sendErrors.no_phone,
};

/** Why a send failed in words, or the code itself. */
const sendErrorText = (code: string): string =>
  SEND_ERRORS[code] ?? fillSlots(D.sendErrors.unknown, { code });

/** No resend per row: the link-wide resend in the head reaches every failed person (UX-R2-13). */
function SendCell({ user }: { user: ShortLinkUser }) {
  return (
    <span className="grid justify-items-start gap-1">
      <SendChip status={user.sendStatus} />
      {user.sendError && (
        <span className="text-xs text-ink-3">{sendErrorText(user.sendError)}</span>
      )}
    </span>
  );
}

export function UsersTable({ link }: { link: ShortLinkDetail }) {
  const dates = useLinkDates();
  const rows = link.userList.map((user) => {
    const visit = visitOf(user, link.visitorList);
    return [
      <PersonLine key="who" look={userLook(user)} />,
      <SendCell key="send" user={user} />,
      visit ? (
        <span key="opened" className="text-xs tabular-nums">{dates.day(visit.firstAt)}</span>
      ) : (
        <span key="opened" className="text-xs font-semibold text-act">{D.notOpenedYet}</span>
      ),
    ];
  });
  return (
    <LinkTable
      id="link-users"
      title={D.users}
      count={counted(D.usersCount, link.userList.length)}
      hint={link.userList.length > 0 ? D.usersHint : D.noUsers}
      head={[D.columns.person, D.columns.send, D.columns.opened]}
      rows={rows}
      keys={link.userList.map((u) => u.id)}
    />
  );
}
