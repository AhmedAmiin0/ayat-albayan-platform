import { backWithin } from '@/core/nav/back-within';
import { ScrollView } from 'react-native';
import { AssistantsSection } from '@/classroom/assistants/AssistantsSection';
import { BackButton, ltr, Screen, ScreenHeader } from '@ab/mobile-kit';
import { MessageSearchRow } from '@/inbox';
import { StudentFileSections } from '@/student-file/components/StudentFileSections';
import { TrialDateSection } from '@/trial-date/components/TrialDateSection';
import { CourseCardSection } from '@/students/course-card/CourseCardSection';
import { RenewRow } from '@/students/course-card/RenewRow';
import { PeopleEditSection } from '@/students/people-edit/PeopleEditSection';
import { BalanceCard } from '@/students/profile/BalanceCard';
import { PayRow } from '@/students/profile/PayRow';
import { GuardianCard } from '@/students/profile/GuardianCard';
import { SiblingsList } from '@/students/profile/SiblingsList';
import { StatusChanger } from '@/students/profile/StatusChanger';
import { StudentFacts } from '@/students/profile/StudentFacts';
import { StudentLinks } from './StudentLinks';
import { StudentMissing } from './StudentMissing';
import { useStudentScreen } from './use-student-screen';

const back = () => backWithin('/students');

/** Quick view (R-MOB-02): editing, adding and merging stay on the web. */
export function StudentScreen() {
  const { query, student, notFound, retry } = useStudentScreen();
  if (!student) {
    return (
      <StudentMissing
        failed={query.isError}
        notFound={notFound}
        onRetry={retry}
        leading={<BackButton onPress={back} />}
      />
    );
  }
  return (
    <Screen>
      <ScreenHeader
        title={student.name}
        size="h2"
        connecting
        subtitle={student.code ? ltr(student.code) : undefined}
        leading={<BackButton onPress={back} />}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 20, paddingBottom: 32 }}>
        <MessageSearchRow />
        <StatusChanger student={student} chatPhone={student.guardian.phone_e164} />
        <CourseCardSection
          studentId={student.id}
          tree="admin"
          chatPhone={student.guardian.phone_e164}
          extra={
            <>
              <RenewRow student={student} />
              <PayRow studentId={student.id} />
            </>
          }
        />
        <StudentLinks studentId={student.id} />
        <BalanceCard studentId={student.id} />
        <StudentFileSections student={student} />
        <TrialDateSection student={student} />
        <StudentFacts student={student} />
        <GuardianCard guardian={student.guardian} />
        <PeopleEditSection studentId={student.id} onRemoved={back} />
        <SiblingsList siblings={student.siblings} />
        <AssistantsSection studentId={student.id} />
      </ScrollView>
    </Screen>
  );
}
