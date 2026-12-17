import type { PillProps } from '@ab/web-kit/components/ui/surface/Pill';

export interface DotProps extends PillProps {
  /** The dot pops in once when the state turns on, never loops. */
  live?: boolean;
}
