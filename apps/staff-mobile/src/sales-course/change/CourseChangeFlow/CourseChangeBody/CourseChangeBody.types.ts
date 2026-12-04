import type {
  CourseChangeFlowProps,
  CourseChangeFlowState,
} from '@/sales-course/change/CourseChangeFlow/CourseChangeFlow.types';

export interface CourseChangeBodyProps extends CourseChangeFlowProps {
  flow: CourseChangeFlowState;
}
