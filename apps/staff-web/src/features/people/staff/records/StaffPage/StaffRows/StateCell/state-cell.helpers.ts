import { t } from '@ab/web-kit';
import { dayText } from '@/features/people/staff/records/day-text';

export const lastDay = (day: string): string => t.hr.list.left.replace('{day}', dayText(day));
