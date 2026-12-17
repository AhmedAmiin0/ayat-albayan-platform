import { Pressable } from 'react-native';
import { linkPressStyle } from './list-row-title.helpers';
import type { ListRowTitleProps } from './ListRowTitle.types';
import { TitleLine } from './TitleLine';
import { useListRowTitle } from './use-list-row-title';

/**
 * ListRow's first line: the name (one line, «…» when long) and the LTR meta beside it. With
 * `link` the name is the row's header: bigger and bolder than the lines below,
 * its own tap target even inside a pressable row.
 */
export function ListRowTitle({ title, meta, metaStrong = false, link }: ListRowTitleProps) {
  const look = useListRowTitle({ linked: link !== undefined, metaStrong });
  if (!link) return <TitleLine title={title} meta={meta} look={look} />;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={link.label}
      onPress={link.onPress}
      hitSlop={{ top: look.slop, bottom: look.slop }}
      style={linkPressStyle}
    >
      <TitleLine title={title} meta={meta} look={look} />
    </Pressable>
  );
}
