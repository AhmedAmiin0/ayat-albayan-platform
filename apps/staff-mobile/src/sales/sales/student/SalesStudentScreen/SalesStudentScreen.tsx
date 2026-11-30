import type { SalesStudentScreenProps } from './SalesStudentScreen.types';
import { formatPhone } from '@ab/core';
import { studentStatusStyle } from '@ab/money';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { t, StatusChip, Button, BackButton, ltr, Screen, ScreenHeader } from '@ab/mobile-kit';
import { MessageSearchRow } from '@/inbox';
import { Note } from '@/more';
import { SalesChannelButton } from '@/student-file';
import { SalesLoadScreen } from '@/sales/sales/components/SalesLoadScreen';
import { familyChatHref } from '@/sales/sales/lib/sales-href';
import { MoneyActionButton } from '@/sales/sales/money-action';
import { StudentSections } from './StudentSections';
import { useSalesStudentScreen } from './use-sales-student-screen';

export function SalesStudentScreen({ packageLink }: SalesStudentScreenProps) {
  const { student, view } = useSalesStudentScreen();
  if (!view) {
    return (
      <SalesLoadScreen
        title={t.sales.student.title}
        query={student}
        notFound={t.sales.student.notFound}
      />
    );
  }
  const { data, acts, phone, about, subtitle } = view;
  const { id, name, status } = data.student;
  return (
    <Screen>
      <ScreenHeader
        title={name}
        subtitle={subtitle}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ gap: 20 }}>
          <MessageSearchRow />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <StatusChip
              {...studentStatusStyle[status]}
              label={t.enums.studentStatus[status]}
              size="sm"
            />
            <Note>{about.join(' · ')}</Note>
          </View>
          {phone ? (
            <Button
              variant="secondary"
              label={`${t.sales.student.chat} ${ltr(formatPhone(phone))}`}
              onPress={() => router.push(familyChatHref('/sales', phone))}
            />
          ) : null}
          <SalesChannelButton studentId={id} />
          {acts ? <MoneyActionButton student={{ id, name, phone }} /> : null}
          <StudentSections view={view} packageLink={packageLink} />
        </View>
      </ScrollView>
    </Screen>
  );
}
