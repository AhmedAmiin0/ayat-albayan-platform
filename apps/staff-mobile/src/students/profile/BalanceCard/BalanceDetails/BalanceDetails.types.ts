import type { StudentBalanceView } from '@ab/money';
import type { TextStyle } from 'react-native';
import type { packageLine } from '@/payments';

export interface BalanceDetailsProps {
  studentId: string;
  current: NonNullable<StudentBalanceView['current']>;
  line: NonNullable<ReturnType<typeof packageLine>>;
  small: TextStyle;
}
