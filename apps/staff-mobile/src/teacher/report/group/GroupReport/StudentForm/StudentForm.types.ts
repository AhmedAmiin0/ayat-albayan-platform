import type { AppTextNode } from '@ab/mobile-kit';
import type { ReactNode, RefObject } from 'react';

export interface StudentFormProps {
  name: string;
  shown: boolean;
  /** The shown form's heading: a form that opens by itself moves the focus to it. */
  heading: RefObject<AppTextNode | null>;
  children: ReactNode;
}
