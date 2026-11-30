import type {
  SalesStudentScreenProps,
  SalesStudentView,
} from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen.types';

export interface StudentSectionsProps {
  view: SalesStudentView;
  packageLink: SalesStudentScreenProps['packageLink'];
}
