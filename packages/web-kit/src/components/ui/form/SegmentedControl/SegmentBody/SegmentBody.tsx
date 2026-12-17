import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { textOf } from '@ab/web-kit/components/ui/form/SegmentedControl/segmented-control.helpers';
import type { SegmentBodyProps } from './SegmentBody.types';

export function SegmentBody<V extends string>({ option, size }: SegmentBodyProps<V>) {
  return size === 'compact' && option.icon ? <Icon name={option.icon} /> : textOf(option, size);
}
