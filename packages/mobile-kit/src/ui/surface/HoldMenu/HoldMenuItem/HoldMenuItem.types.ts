import type { ComponentType } from 'react';

/** «danger» marks the destructive row (red, set apart); it goes last. */
export type HoldMenuTone = 'default' | 'danger';

export interface HoldMenuIconProps {
  color: string;
  size?: number;
}

export interface HoldMenuItemProps {
  label: string;
  /** The spoken name when it says more than the label (e.g. the file's name). */
  accessibilityLabel?: string;
  /** A decorative line icon at the row's start; the label names the action. */
  icon?: ComponentType<HoldMenuIconProps>;
  tone?: HoldMenuTone;
  /** Shown but not pressable; the caller puts the reason in a note under it. */
  disabled?: boolean;
  busy?: boolean;
  onPress: () => void;
}
