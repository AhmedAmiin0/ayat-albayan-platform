import { Fragment } from 'react';
import { InsetGroup, ListRow, StatusChip, t } from '@ab/mobile-kit';
import { useVersionList } from './use-version-list';
import type { VersionListProps } from './VersionList.types';
import { VersionPrices } from './VersionPrices';

/** One card of versions; the open one's prices sit right under its row. */
export function VersionList(props: VersionListProps) {
  const { rows, hint } = useVersionList(props);
  return (
    <InsetGroup>
      {rows.map((row) => (
        <Fragment key={row.version.id}>
          <ListRow
            title={row.title}
            subtitle={row.subtitle}
            accessibilityHint={hint}
            trailing={
              row.current ? (
                <StatusChip tone="ok" glyph="fill" label={t.mobilePriceLists.current} size="sm" />
              ) : undefined
            }
            onPress={() => props.onToggle(row.version.id)}
          />
          {row.open ? <VersionPrices version={row.version} /> : null}
        </Fragment>
      ))}
    </InsetGroup>
  );
}
