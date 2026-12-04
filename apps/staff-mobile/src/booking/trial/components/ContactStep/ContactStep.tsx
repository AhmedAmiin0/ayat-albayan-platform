import { View } from 'react-native';
import { t, Button, FormLabel } from '@ab/mobile-kit';
import { ContactPills } from './ContactPills';
import type { ContactStepProps } from './ContactStep.types';
import { GuardianFields } from './GuardianFields';
import { StudentPhoneFields } from './StudentPhoneFields';
import { useContactStep } from './use-contact-step';

/** R-LEAD-06: the trial's contact answers, checked when Next is pressed. */
export function ContactStep(props: ContactStepProps) {
  const { tried, next } = useContactStep(props);
  const part = { value: props.value, onChange: props.onChange, tried };
  return (
    <View style={{ gap: 14 }}>
      <FormLabel>{t.booking.fromLead}</FormLabel>
      <StudentPhoneFields {...part} />
      <GuardianFields {...part} />
      <ContactPills {...part} withDuration={props.withDuration} />
      <Button label={t.booking.next} onPress={next} />
    </View>
  );
}
