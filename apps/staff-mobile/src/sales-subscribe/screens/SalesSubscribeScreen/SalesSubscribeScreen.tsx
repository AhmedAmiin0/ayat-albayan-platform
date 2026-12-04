import { ScrollView } from 'react-native';
import {
  t,
  Button,
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
} from '@ab/mobile-kit';
import { SalesSubscribeForm } from '@/sales-subscribe/components/SalesSubscribeForm';
import { useSalesSubscribeScreen } from './use-sales-subscribe-screen';

/** A new package for one of her students only (R-ASST-01), then its days and payment. */
export function SalesSubscribeScreen() {
  const { phone, family, students, renew, studentId, setPicked, renewing, back, courseDays } =
    useSalesSubscribeScreen();
  const form =
    students.length === 0 ? (
      <EmptyState title={t.salesMoney.noOwnStudents} />
    ) : (
      <>
        {courseDays ? (
          <Button variant="secondary" label={t.booking.courseDays} onPress={courseDays} />
        ) : null}
        <SalesSubscribeForm
          phone={phone}
          students={students}
          studentId={studentId}
          onPick={setPicked}
          renew={renew}
          onDone={back}
        />
      </>
    );
  const loaded = family.data ? form : null;
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={renewing ? t.students.renew : t.salesMoney.newSubscription}
          leading={<BackButton onPress={back} />}
        />
        {family.isError ? <ErrorState onRetry={() => void family.refetch()} /> : loaded}
      </ScrollView>
    </Screen>
  );
}
