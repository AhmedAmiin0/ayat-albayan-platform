import type * as React from 'react';

export interface IconButtonProps extends React.ComponentProps<'button'> {
  /** Accessible name; name the row it acts on. */
  label: string;
}
