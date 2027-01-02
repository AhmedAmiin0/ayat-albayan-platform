import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { LINK } from './open-lines.helpers';
import type { OpenLinesProps } from './OpenLines.types';

/** Each open thing with how many there are, as a link for whoever may open its page. */
export function OpenLines({ lines, quiet, onFollow }: OpenLinesProps) {
  if (lines.length === 0) {
    return quiet ? null : <p className="text-sm text-ink-2">{t.hr.file.ending.nothingOpen}</p>;
  }
  return (
    <section aria-label={t.hr.file.ending.stillOpen} className="grid gap-1 text-sm">
      <h3 className="font-semibold">{t.hr.file.ending.stillOpen}</h3>
      <p className="text-ink-2">{t.hr.file.ending.stillOpenHint}</p>
      <ul className="flex flex-wrap gap-x-5">
        {lines.map(({ item, name, count, link }) => (
          <li key={item} className="flex min-h-11 items-center gap-2 tabular-nums">
            {link ? (
              <Link {...link} className={LINK} onClick={onFollow}>
                {name} <span className="font-normal text-ink-2">{count}</span>
              </Link>
            ) : (
              <>
                <span className="font-medium">{name}</span>
                <span className="text-ink-2">{count}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
