import type {
  SegmentOption,
  SegmentSize,
} from '@ab/web-kit/components/ui/form/SegmentedControl/SegmentedControl.types';

export interface SegmentBodyProps<V extends string> {
  option: SegmentOption<V>;
  size: SegmentSize;
}
