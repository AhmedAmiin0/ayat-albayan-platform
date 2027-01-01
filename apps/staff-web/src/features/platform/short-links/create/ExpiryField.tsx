import {
  dayEndExpiry, expiresAtOf, expiryDayChoices, expiryDayRange, fillSlots, type LinkExpiry,
} from '@ab/client-core';
import { counted } from '@ab/core';
import { localDateIn } from '@ab/time';
import { useId } from 'react';
import { RadioChips, Input, NuqtaGlyph, t } from '@ab/web-kit';
import { useLinkDates } from '@/features/platform/short-links/shared/use-link-dates';

const F = t.shortLinks.form;
const OTHER = 'date';

interface ExpiryFieldProps {
  expiry: LinkExpiry;
  onChange: (next: LinkExpiry) => void;
  error?: string | undefined;
}

const optionsFor = (defaultDays: number) => [
  ...expiryDayChoices(defaultDays).map((n) => ({ value: String(n), label: counted(F.days, n) })),
  { value: OTHER, label: F.otherDate },
];

const chipOf = (expiry: LinkExpiry): string =>
  expiry.kind === 'days' ? String(expiry.days) : OTHER;

/** The usual days or another date, when it ends, and when it is deleted with its visits. */
export function ExpiryField({ expiry, onChange, error }: ExpiryFieldProps) {
  const dates = useLinkDates();
  const dateId = useId();
  const clock = { now: dates.now, tz: dates.tz };
  const at = expiresAtOf(expiry, clock);
  const day = at ? localDateIn(Date.parse(at), dates.tz) : '';
  const range = expiryDayRange(clock);
  const pickDay = (value: string) => {
    if (value === '') return;
    onChange(dayEndExpiry(value, dates.tz));
  };
  const pick = (value: string) =>
    onChange(value === OTHER ? dayEndExpiry(day, dates.tz) : { kind: 'days', days: Number(value) });
  return (
    <div className="grid gap-2">
      <RadioChips
        name="expiry"
        legend={F.expiry}
        options={optionsFor(dates.defaultDays)}
        value={chipOf(expiry)}
        onChange={pick}
      />
      {expiry.kind === 'date' && (
        <Input
          id={dateId}
          type="date"
          aria-label={F.otherDate}
          className="max-w-[220px]"
          min={range.min}
          max={range.max}
          value={day}
          onChange={(e) => pickDay(e.target.value)}
        />
      )}
      {at && (
        <p className="text-sm font-semibold">{fillSlots(F.endsAt, { date: dates.dayClock(at) })}</p>
      )}
      <p className="text-xs text-ink-3">
        {fillSlots(F.purgeNote, { days: counted(F.days, dates.purgeDays) })}
      </p>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <NuqtaGlyph shape="struck" />
          {error}
        </p>
      )}
    </div>
  );
}
