import { earlierWords } from '@ab/client-core';
import type { SalesPaymentView } from '@ab/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { t, type, useTheme, AppText, Button, NuqtaGlyph, money, WarnLine } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { ButtonRow } from '@/core/ui/actions';

interface TransferDoneProps {
  payment: SalesPaymentView;
  /** The payment is of an earlier press: nothing was booked now, so nothing is called recorded. */
  earlier?: boolean;
  /** What the package still owes, as it was read after the payment. */
  rest?: number | undefined;
  onDone: () => void;
}

const earlierLine = ({ amount, currency }: SalesPaymentView, rest: number | undefined): string =>
  earlierWords(t.payments, {
    amount: money(amount, currency),
    rest: rest === undefined ? undefined : money(rest, currency),
  });

/** dismissTo pops the chat group back to the tabs; a push would stack a second tab host. */
export function TransferDone({ payment, earlier = false, rest, onDone }: TransferDoneProps) {
  const { color } = useTheme();
  const m = t.salesMoney;
  const amount = money(payment.amount, payment.currency);
  const base = useTreeBase();
  const more = base === '/sales' ? '/sales/more' : '/more/sales';
  const course = { pathname: '/inbox/sales-course', params: { studentId: payment.student.id } };
  const earlierText = earlierLine(payment, rest);
  return (
    <View style={{ gap: 12 }}>
      {earlier ? (
        <View accessible accessibilityRole="alert" accessibilityLabel={earlierText}>
          <WarnLine message={earlierText} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <NuqtaGlyph shape="fill" color={color.ok} size={14} />
          <AppText
            accessibilityRole="alert"
            style={{
              fontFamily: type.display,
              fontSize: type.size.h2,
              lineHeight: type.lineHeight(type.size.h2, true),
              color: color.ink,
            }}
          >
            {payment.student.status === 'active' ? m.becameSubscribed : m.transferSaved}
          </AppText>
        </View>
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
