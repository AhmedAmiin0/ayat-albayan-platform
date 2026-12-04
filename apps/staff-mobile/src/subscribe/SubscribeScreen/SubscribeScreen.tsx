import { backWithin } from '@/core/nav/back-within';
import { ScrollView } from 'react-native';
import { t, BackButton, ErrorState, Screen, ScreenHeader } from '@ab/mobile-kit';
import { CustomAmountPill } from '@/payments';
import { CustomPriceField } from '@/subscribe/custom-price/CustomPriceField';
import { NoCommissionNote } from '@/subscribe/NoCommissionNote';
import { PricingInputs } from '@/subscribe/PricingInputs';
import { PriceSection, StartDayField, StudentPills } from '@/subscribe/SubscribeParts';
import { SaveFooter } from './SaveFooter';
import { useSubscribeScreen } from './use-subscribe-screen';

const back = () => backWithin('/inbox');

/** A first day before the academy's today also asks lessons already used, sent only above 0. */
export function SubscribeScreen() {
  const s = useSubscribeScreen();
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={s.renew ? t.inbox.subscription.renew : t.subscriptions.new}
          subtitle={s.subtitle}
          leading={<BackButton onPress={back} />}
        />
        {s.profile.isError ? <ErrorState onRetry={s.retry} /> : null}
        <StudentPills family={s.family} value={s.studentId} onChange={s.setStudentId} />
        <PricingInputs
          form={s.form}
          onChange={s.patchForm}
          discountExtra={<CustomAmountPill on={s.custom.on} onChange={s.custom.setOn} />}
        />
        <PriceSection quote={s.quote} />
        <CustomPriceField price={s.custom} />
        <StartDayField days={s.days} value={s.startsOn} onChange={s.setPicked} />
        <NoCommissionNote
          startsOn={s.startsOn}
          usedBefore={s.used.body.lessonsUsedBefore ?? 0}
          now={s.now}
        />
        {s.used.field}
        <SaveFooter
          save={s.save}
          studentId={s.studentId}
          canSave={s.canSave}
          onStartFrom={s.setPicked}
          onSubmit={s.submit}
        />
      </ScrollView>
    </Screen>
  );
}
