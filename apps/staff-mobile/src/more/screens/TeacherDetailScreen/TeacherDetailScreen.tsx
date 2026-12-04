import { teacherStatusStyle } from '@ab/money';
import { teacherName } from '@ab/schedule';
import { ScrollView } from 'react-native';
import { t, Button, BackButton, Screen, ScreenHeader, StatusChip, locale } from '@ab/mobile-kit';
import { TeacherContact } from '@/more/teachers/TeacherContact';
import { TeacherUsername } from '@/more/teachers/TeacherUsername';
import { TeacherCalendarOwner } from '@/more/teachers/TeacherCalendarOwner';
import { TeacherStudentsSection } from '@/more/sections/TeacherStudentsSection';
import { UpcomingTimeOff } from '@/more/availability/UpcomingTimeOff';
import { WeeklyAvailability } from '@/more/availability/WeeklyAvailability';
import { TeacherMissing } from './TeacherMissing';
import { TeacherPhoto } from './TeacherPhoto';
import { useTeacherDetailScreen } from './use-teacher-detail-screen';

/** R-TCH-01, R-TCH-02: read-only except the login username (teachers.write, docs/30 §7). */
export function TeacherDetailScreen() {
  const { teacher, status, admin, missing, back, open } = useTeacherDetailScreen();
  const backButton = <BackButton onPress={back} />;
  const data = teacher.data;
  if (!data)
    return (
      <TeacherMissing
        back={backButton}
        failed={teacher.isError}
        missing={missing}
        onRetry={() => void teacher.refetch()}
      />
    );
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
      >
        <ScreenHeader title={teacherName(data, locale)} leading={backButton} />
        <StatusChip
          {...teacherStatusStyle[data.status]}
          label={t.enums.teacherStatus[data.status]}
        />
        <TeacherPhoto teacher={data} admin={admin} />
        <Button
          variant="secondary"
          label={t.calendar.teacherCalendar}
          onPress={() => open(`/more/teachers/calendar/${data.id}`)}
        />
        <Button
          variant="secondary"
          label={t.earnings.open}
          onPress={() => open(`/more/teachers/earnings/${data.id}`)}
        />
        <TeacherStudentsSection teacherId={data.id} status={status} />
        <TeacherContact teacher={data} />
        <TeacherUsername key={data.username ?? ''} teacher={data} />
        <TeacherCalendarOwner teacherId={data.id} />
        <WeeklyAvailability teacher={data} />
        <UpcomingTimeOff teacherId={data.id} />
      </ScrollView>
    </Screen>
  );
}
