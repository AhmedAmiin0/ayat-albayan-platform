import type { ReactNode } from 'react';

/** Tests only: the router's Link as a plain anchor-free span with its text. */
export function FakeLink({ children }: { children?: ReactNode }) {
  return <span>{children}</span>;
}
