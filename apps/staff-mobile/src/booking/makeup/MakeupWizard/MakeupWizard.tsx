import { ScrollView } from 'react-native';
import { t, BackButton, ScreenHeader } from '@ab/mobile-kit';
import { BookedPanel } from '@/booking/shared/BookedPanel';
import { MissedHeader } from '@/booking/makeup/MissedHeader';
import { MakeupSteps } from './MakeupSteps';
import type { MakeupWizardProps } from './MakeupWizard.types';
import { useMakeupWizard } from './use-makeup-wizard';

export function MakeupWizard({ source }: MakeupWizardProps) {
  const { book, back, leave, position, stepProps } = useMakeupWizard(source);
  return (
    <>
      <ScreenHeader
        title={t.booking.makeup.title}
        subtitle={book.isSuccess ? undefined : position}
        leading={<BackButton busy={book.isPending} onPress={back} />}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <MissedHeader source={source} />
        {book.isSuccess ? (
          <BookedPanel
            makeup
            result={book.data}
            teacherName={stepProps.draft.teacher.name}
            tz={source.tz}
            onDone={leave}
          />
        ) : (
          <MakeupSteps {...stepProps} />
        )}
      </ScrollView>
    </>
  );
}
