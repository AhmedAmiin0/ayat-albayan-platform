import { ScrollView } from 'react-native';
import { t, BackButton, Screen, ScreenHeader } from '@ab/mobile-kit';
import { PayForm } from '@/earnings/components/PayForm';
import type { TeacherEarningsState } from '@/earnings/screens/TeacherEarningsScreen/TeacherEarningsScreen.types';

export function PayingView({ s, outstanding }: { s: TeacherEarningsState; outstanding: number }) {
  return (
    <Screen>
      <ScreenHeader title={t.earnings.payTitle} leading={<BackButton onPress={s.goBack} />} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <PayForm
          teacherId={s.id}
          selected={s.selected}
          outstanding={outstanding}
          onDone={s.onPaid}
        />
      </ScrollView>
    </Screen>
  );
}
