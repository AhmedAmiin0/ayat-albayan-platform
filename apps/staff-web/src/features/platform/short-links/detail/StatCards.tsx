import { fillSlots, notOpenedCount, usageText } from '@ab/client-core';
import type { ShortLinkDetail } from '@ab/shared';
import { counted } from '@ab/core';
import type { ReactNode } from 'react';
import { Button, t } from '@ab/web-kit';
import { useLinkDates } from '@/features/platform/short-links/shared/use-link-dates';

const D = t.shortLinks.detail;

function Stat({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <div className="grid content-start gap-2 rounded-md border border-rule p-4">
      <span className="text-xs text-ink-3">{label}</span>
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      {children}
    </div>
  );
}

/** No bar without a limit. */
function VisitorsStat({ link }: { link: ShortLinkDetail }) {
  const max = link.maxUsers;
  const used = max === null ? 0 : Math.min(100, Math.round((link.visitors / max) * 100));
  return (
    <Stat label={D.visitors} value={usageText(link, t.shortLinks.list)}>
      {max !== null && (
        <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-sunk">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${used}%` }} />
        </span>
      )}
    </Stat>
  );
}

interface StatCardsProps {
  link: ShortLinkDetail;
  /** The not-opened count opens the recipients tab. */
  onRecipients: () => void;
}

function UsersStat({ link, onRecipients }: StatCardsProps) {
  const waiting = notOpenedCount(link);
  const value = link.users > 0 ? String(link.users) : t.shortLinks.audience.anyone;
  return (
    <Stat label={D.users} value={value}>
      {waiting > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={onRecipients}
        >
          {counted(D.notOpened, waiting)}
        </Button>
      )}
    </Stat>
  );
}

function RemainingStat({ link }: { link: ShortLinkDetail }) {
  const dates = useLinkDates();
  const { parts, text } = dates.expiry(link);
  const value = parts.kind === 'in_days' ? counted(t.shortLinks.form.days, parts.days) : text;
  return (
    <Stat label={D.remaining} value={value}>
      <span className="text-xs text-ink-3">
        {fillSlots(D.until, { date: dates.weekday(link.expiresAt) })}
      </span>
    </Stat>
  );
}

export function StatCards({ link, onRecipients }: StatCardsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <VisitorsStat link={link} />
      <UsersStat link={link} onRecipients={onRecipients} />
      <RemainingStat link={link} />
    </div>
  );
}
