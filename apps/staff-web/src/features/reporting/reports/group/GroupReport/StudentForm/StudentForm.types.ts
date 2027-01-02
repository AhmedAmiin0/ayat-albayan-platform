import type { ReactNode, RefObject } from 'react';

export interface StudentFormProps {
  /** The heading; null in a lesson with one student. */
  name: string | null;
  shown: boolean;
  /** The shown form's heading: a form that opens by itself moves the focus to it. */
  heading: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
}
