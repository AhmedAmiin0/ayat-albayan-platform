import type { StudentContactProps } from './StudentContact.types';
import { formatPhone } from '@ab/core';
import { studentStatusStyle } from '@ab/money';
import { router } from 'expo-router';
import { View } from 'react-native';
import { t, StatusChip, Button, ltr } from '@ab/mobile-kit';
import { MessageSearchRow } from '@/inbox';
import { Note } from '@/more';
import { SalesChannelButton } from '@/student-file';
import { familyChatHref } from '@/sales/sales/lib/sales-href';

/** The search row, the status and program line, the family chat and the channel button. */
export function StudentContact({ student, about }: StudentContactProps) {
  const phone = student.guardian_phone;
  const status = student.status;
  return (
    <>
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
      <SalesChannelButton studentId={student.id} />
    </>
  );
}
