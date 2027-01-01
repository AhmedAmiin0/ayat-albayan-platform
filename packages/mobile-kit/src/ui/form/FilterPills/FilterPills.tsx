import { PillButton } from '../PillButton';
import { followedValue } from './filter-pills.helpers';
import type { FilterPillsProps } from './FilterPills.types';
import { ScrollRow } from './ScrollRow';
import { WrapRow } from './WrapRow';

/** The pick the row scrolls to: none without `follow` or with nothing picked. */
const followedValue = (follow: boolean | undefined, value: string | null): string | undefined =>
  follow ? (value ?? undefined) : undefined;

/**
 * Single-choice pills (docs/07 §12 Today, §9 fihris under 900px): tabs or radios. Filters scroll
 * sideways in one row; a picker passes `wrap` and shows every option.
 */
export function FilterPills<V extends string>({
  items,
  value,
  onChange,
  accessibilityLabel,
  role = 'tablist',
  wrap = false,
  fit = false,
  dense = false,
  follow,
}: FilterPillsProps<V>) {
  const Row = wrap ? WrapRow : ScrollRow;
  const pill = role === 'radiogroup' ? 'radio' : 'tab';
  const followed = followedValue(follow, value);
  return (
    <Row
      role={role}
      accessibilityLabel={accessibilityLabel}
      fit={fit}
      dense={dense}
      follow={followed}
    >
      {items.map((item) => (
        <PillButton
          key={item.value}
          item={item}
          selected={item.value === value}
          role={pill}
          tight={fit || dense}
          onPress={onChange}
        />
      ))}
    </Row>
  );
}
