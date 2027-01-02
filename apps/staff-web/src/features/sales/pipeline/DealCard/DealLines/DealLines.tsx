import { Ltr, t } from '@ab/web-kit';
import type { DealLinesProps } from './DealLines.types';

/** The contact (a number left to right), the channel chip and the age, "no owner". */
export function DealLines({ view }: DealLinesProps) {
  const { contact } = view;
  return (
    <>
      <p className="min-w-0 max-w-full text-sm text-ink-2 wrap-anywhere">
        {contact.kind === 'number' ? <Ltr>{contact.text}</Ltr> : contact.text}
      </p>
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
        {view.channel !== null && (
          <span className="inline-flex h-6 items-center rounded-full bg-lapis-wash px-2 text-xs text-lapis">
            {view.channel}
          </span>
        )}
        <span className="tabular-nums">{view.age}</span>
      </p>
      {view.noOwner && <p className="text-xs text-ink-3">{t.crm.pipeline.owner.none}</p>}
    </>
  );
}
