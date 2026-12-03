import { ScrollView } from 'react-native';
import { t, BackButton, Screen, ScreenHeader } from '@ab/mobile-kit';
import { RegistrationForm } from '@/registration-check/components/RegistrationForm';
import { CheckOutcome } from '@/registration-check/components/CheckOutcome';
import { useRegistrationCheckScreen } from './use-registration-check-screen';

/**
 * /…/registration-check[?phone=…] (docs/16 row 23), from the sales chat header
 * (the thread's number filled in and checked) and the students tab header: is this family or child
 * already registered? Name, code, status and teacher only. Needs students.check_registration.
 */
export function RegistrationCheckScreen() {
  const s = useRegistrationCheckScreen();
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title={t.registrationCheck.title} leading={<BackButton onPress={s.back} />} />
        {s.allowed ? (
          <>
            <RegistrationForm
              by={s.by}
              onBy={s.pick}
              text={s.text}
              onText={s.onText}
              onSubmit={s.submit}
              busy={s.check.isFetching}
              error={s.invalid}
            />
            {s.shown ? <CheckOutcome check={s.check} by={s.shown.by} pending={null} /> : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
