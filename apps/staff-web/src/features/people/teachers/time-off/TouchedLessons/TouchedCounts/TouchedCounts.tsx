import { t } from '@ab/web-kit';
import type { TouchedCountsProps } from './TouchedCounts.types';
import { useTouchedCounts } from './use-touched-counts';

export function TouchedCounts(props: TouchedCountsProps) {
  const v = useTouchedCounts(props);
  if (v.none) return <p>{t.hr.standIn.web.touched.none}</p>;
  return (
    <div className="grid gap-2">
      <ul className="grid gap-0.5 font-semibold">
        {v.counts.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {v.rows.length > 0 && (
        <>
          <ul className="grid gap-1 text-xs text-ink-2">
            {v.rows.map((row) => (
              <li key={row.id}>
                <span className="tabular-nums">{row.when}</span>
                {' · '}
                <span>{row.who}</span>
              </li>
            ))}
            {v.more && <li>{v.more}</li>}
          </ul>
          <p className="text-xs text-ink-2">{v.zone}</p>
        </>
      )}
      <p className="text-ink-2">{t.hr.standIn.web.touched[props.act]}</p>
    </div>
  );
}
