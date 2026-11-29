import type { Ref } from 'react';
import type { AppTextNode } from '../../../primitives/AppText';

export interface HeaderTitleProps {
  title: string;
  /** Only a number the API returned; undefined while it loads. */
  count?: number;
  titleRef?: Ref<AppTextNode>;
}
