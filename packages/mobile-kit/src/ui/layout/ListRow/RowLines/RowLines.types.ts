import type { ListRowProps } from '../ListRow.types';

export type RowLinesProps = Pick<
  ListRowProps,
  | 'title'
  | 'meta'
  | 'metaStrong'
  | 'titleLink'
  | 'subtitle'
  | 'subtitleLeading'
  | 'subtitleLabel'
  | 'tags'
>;
