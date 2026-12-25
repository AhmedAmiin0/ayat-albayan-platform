import { useServerNow } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { useState } from 'react';
import {
  pathKey,
  t,
  useHolds,
  Button,
  BackButton,
  ErrorState,
  Screen,
  ScreenHeader,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { studentProfileQuery } from '@/students';
import { localDate } from '@/today';
import { adminCancelPackage, CustomAmountPill } from '@/payments';
import { CustomPriceField } from '@/subscribe/custom-price/CustomPriceField';
import { useCustomPrice } from '@/subscribe/custom-price/use-custom-price';
import { EarlierPackage } from '@/subscribe/EarlierPackage';
import { NoCommissionNote } from '@/subscribe/NoCommissionNote';
import { OpenPackageError } from '@/subscribe/OpenPackageError';
import { PricingInputs } from '@/subscribe/PricingInputs';
import { formFrom, type FormPrefill } from '@/subscribe/form-prefill';
import { pricingOf, startDays, subscribeErrorText } from '@/subscribe/subscribe-form';
import { PriceSection, SavedPanel, StartDayField, StudentPills } from '@/subscribe/SubscribeParts';
import { useCreateSubscription, useSubscriptionQuote } from '@/subscribe/use-subscribe';
import { expectedPriceOf } from '@/subscribe/price-changed';
import { usePastUsedBefore } from '@/subscribe/UsedBeforeField';
import { childLine, familyOf } from './student-family';

type Params = FormPrefill & { studentId?: string; startsOn?: string; renew?: string };

const back = () => backWithin('/inbox');
/** The academy's packages list: the open package is there to pay or cancel. */
const openPackages = () => router.push('/more/money/subscriptions');

/** GET /students/:id (the student screen's key): name, code, zone and the siblings to pick from. */
function useProfile(id: string) {
  return useQuery({ ...studentProfileQuery(id), enabled: id !== '' });
}

/** A first day before the academy's today also asks lessons already used, sent only above 0. */
export function SubscribeScreen() {
  const params = useLocalSearchParams<Params>();
  const first = params.studentId ?? '';
  const profile = useProfile(first);
  const [studentId, setStudentId] = useState(first);
  const [form, setForm] = useState(() => formFrom(params));
  const now = useServerNow();
  const { family, tz } = familyOf(profile.data);
  const today = localDate(now, tz);
  const [picked, setPicked] = useState(params.startsOn);
  const startsOn = picked ?? today;
  const pricing = pricingOf(form);
  const quote = useSubscriptionQuote(studentId, pricing);
  const priced = quote.isSuccess && !quote.isPlaceholderData;
  const used = usePastUsedBefore({ startsOn, quote: quote.data, now, today });
  // Off sends the default body, on adds the typed package price.
  const custom = useCustomPrice(quote.data);
  const extra = { ...used.body, ...custom.body, ...expectedPriceOf(quote.data) };
  const entered = pricing && { studentId, pricing, startsOn, ...extra };
  const save = useCreateSubscription(studentId, entered);
  const base = useTreeBase();
  const books = useHolds('booking.write');
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  const submit = () => {
    if (entered) save.send(entered);
  };

  return (
    <Screen>
      <KeyboardScroll
        testID="form-scroll"
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
      >
        <ScreenHeader
          title={params.renew ? t.inbox.subscription.renew : t.subscriptions.new}
          subtitle={childLine(family.find((f) => f.id === studentId))}
          leading={<BackButton onPress={back} />}
        />
        {profile.isError ? <ErrorState onRetry={() => void profile.refetch()} /> : null}
        <StudentPills
          family={family}
          value={studentId}
          onChange={setStudentId}
          disabled={save.saving}
        />
        <PricingInputs
          form={form}
          onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          discountExtra={<CustomAmountPill on={custom.on} onChange={custom.setOn} />}
        />
        {pricing ? <PriceSection quote={quote} /> : null}
        <CustomPriceField price={custom} />
        <StartDayField
          days={startDays(now, tz, params.startsOn)}
          value={startsOn}
          onChange={setPicked}
        />
        <NoCommissionNote
          startsOn={startsOn}
          usedBefore={used.body.lessonsUsedBefore ?? 0}
          now={now}
        />
        {used.field}
        <EarlierPackage made={save.earlier} />
        {save.error ? (
          <OpenPackageError
            error={save.error}
            text={subscribeErrorText(save.error, 'save')}
            onOpen={openPackages}
            onStartFrom={setPicked}
            cancelUnpaid={{
              cancel: adminCancelPackage,
              stale: [['students', studentId], pathKey('/subscriptions')],
              onDone: save.clear,
            }}
          />
        ) : null}
        {save.saved ? (
          <SavedPanel
            onBack={back}
            onCourse={books && save.saved.status === 'active' ? () => router.replace(wizard) : undefined}
          />
        ) : (
          <Button
            label={save.saving ? t.common.saving : t.inbox.subscription.make}
            busy={save.saving}
            disabled={!priced || !custom.ok}
            onPress={submit}
          />
        )}
      </KeyboardScroll>
    </Screen>
  );
}
