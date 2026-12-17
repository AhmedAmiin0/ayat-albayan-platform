import { MissingFile } from './MissingFile';
import { ResourceLink } from './ResourceLink';
import type { Props } from './ResourceRow.types';
import { ResourceVoice } from './ResourceVoice';
import { shownAs } from './resource-row.helpers';

export function ResourceRow({ item }: Props) {
  const row = shownAs(item);
  return (
    <li>
      {row.as === 'out' && <ResourceLink item={item} url={row.url} />}
      {row.as === 'play' && <ResourceVoice item={item} url={row.url} />}
      {row.as === 'missing' && <MissingFile item={item} />}
    </li>
  );
}
