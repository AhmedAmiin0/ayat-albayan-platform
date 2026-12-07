import type { Ref } from 'react';
import type { AppTextNode } from '../../../primitives/AppText';

export interface HeaderTitleProps {
  title: string;
  count: number | undefined;
  titleRef: Ref<AppTextNode> | undefined;
}
