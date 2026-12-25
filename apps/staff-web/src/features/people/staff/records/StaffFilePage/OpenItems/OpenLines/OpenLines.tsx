import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import type { OpenLinesProps } from './OpenLines.types';

const G = t.hr.file.ending;
const LINK =
  'inline-flex min-h-11 items-center gap-2 font-medium text-lapis underline-offset-4 hover:underline';

/** Each open thing with how many there are, as a link for whoever may open its page. */
export function OpenLines({ lines, quiet }: OpenLinesProps) {
  if (lines.length === 0) {
    return quiet ? null : <p className="text-sm text-ink-2">{G.nothingOpen}</p>;
  }
  return (
    <section aria-label={G.stillOpen} className="grid gap-1 text-sm">
      <h3 className="font-semibold">{G.stillOpen}</h3>
      <p className="text-ink-2">{G.stillOpenHint}</p>
      <ul className="flex flex-wrap gap-x-5">
        {lines.map(({ item, name, count, link }) => (
          <li key={item} className="flex min-h-11 items-center gap-2 tabular-nums">
            {link ? (
              <Link {...link} className={LINK}>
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
