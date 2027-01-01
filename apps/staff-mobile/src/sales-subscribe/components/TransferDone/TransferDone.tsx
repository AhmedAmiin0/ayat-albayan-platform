import { earlierWords } from '@ab/client-core';
import type { SalesPaymentView } from '@ab/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { t, type, useTheme, AppText, Button, money, WarnLine } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { ButtonRow } from '@/core/ui/actions';
import { SavedTitle } from './SavedTitle';

interface TransferDoneProps {
  payment: SalesPaymentView;
  /** The payment is of an earlier press: the amount entered last is not booked. */
  earlier?: boolean;
  /** Its amount is the one entered last. */
  same?: boolean;
  /** What the package still owes, as it was read after the payment. */
  rest?: number | undefined;
  onDone: () => void;
}

/** dismissTo pops the chat group back to the tabs; a push would stack a second tab host. */
export function TransferDone(props: TransferDoneProps) {
  const { payment, earlier = false, same = false, rest, onDone } = props;
  const { color } = useTheme();
  const m = t.salesMoney;
  const amount = money(payment.amount, payment.currency);
  const base = useTreeBase();
  const more = base === '/sales' ? '/sales/more' : '/more/sales';
  const course = { pathname: '/inbox/sales-course', params: { studentId: payment.student.id } };
  return (
    <View style={{ gap: 12 }}>
      {earlier ? (
        <WarnLine
          title
          message={earlierWords(t.payments, {
            amount,
            rest: rest === undefined ? undefined : money(rest, payment.currency),
            same,
          })}
        />
      ) : (
        <SavedTitle status={payment.student.status} />
      )}
      <AppText style={{ fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 }}>
        {`${payment.student.name} · ${amount}`}
      </AppText>
      <Button label={m.done} onPress={onDone} />
      <ButtonRow testID="transfer-done-actions">
        <Button
          variant="secondary"
          label={t.booking.bookCourseDays}
          onPress={() => router.push(inTree(base, course))}
        />
        <Button
          variant="secondary"
          label={m.openMyPayments}
          onPress={() => router.dismissTo(`${more}/earnings?view=payments`)}
        />
      </ButtonRow>
    </View>
  );
}
