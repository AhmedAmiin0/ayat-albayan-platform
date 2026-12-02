import { chatBinding, type SalesPaymentView } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { useState } from 'react';
import {
  t,
  BackButton,
  ltr,
  Screen,
  ScreenHeader,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { chosenOpen, openPackages, useSalesFamily } from '@/sales-subscribe/lib/family';
import { TransferBody } from './TransferBody';

type Params = Partial<Record<'phone' | 'subscriptionId', string>>;

/** Bank transfer for her owed package (R-ASST-04); a paid trial makes the student subscribed. */
export function SalesTransferScreen() {
  const params = useLocalSearchParams<Params>();
  const phone = params.phone ?? '';
  const family = useSalesFamily(phone);
  const open = openPackages(family.data);
  const [picked, setPicked] = useState(params.subscriptionId);
  const [done, setDone] = useState<SalesPaymentView | null>(null);
  const sub = chosenOpen(open, picked);
  const students = family.data?.students ?? [];
  const bind = sub ? chatBinding(students, { studentId: sub.student.id, phone }) : {};
  const base = useTreeBase();
  const back = () => backWithin(inTree(base, '/inbox'));
  return (
    <Screen>
      <KeyboardScroll
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
        keyboardDismissMode="on-drag"
      >
        <ScreenHeader
          title={t.salesMoney.stepTransfer}
          {...(sub ? { subtitle: `${sub.student.name} · ${ltr(sub.student.code)}` } : {})}
          leading={<BackButton onPress={back} />}
        />
        <TransferBody
          done={done}
          failed={family.isError}
          family={family.data}
          onRetry={() => void family.refetch()}
          onBack={back}
          packages={{ open, sub, phone, bind, onPick: setPicked, onDone: setDone }}
        />
      </KeyboardScroll>
    </Screen>
  );
}
