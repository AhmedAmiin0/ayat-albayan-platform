import { PillButton } from '../PillButton';
import type { FilterPillsProps } from './FilterPills.types';
import { ScrollRow } from './ScrollRow';
import { WrapRow } from './WrapRow';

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
  follow = false,
  dense = false,
}: FilterPillsProps<V>) {
  const Row = wrap ? WrapRow : ScrollRow;
  const pill = role === 'radiogroup' ? 'radio' : 'tab';
  const followed = follow ? value : undefined;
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
