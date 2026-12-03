import { routePath } from '@ab/core';
import { cancelOffered } from '@ab/money';
import { subscriptionRoutes } from '@ab/shared';
import { pathKey, type, useTheme, AppText, call } from '@ab/mobile-kit';
import { CancelPackage } from '@/payments';
import { StartDateEdit, UsedBeforeEdit } from '@/subscribe';
import { packageName, paidLine, usedOf } from '@/core/lib/money/format';
import type { BalanceDetailsProps } from './BalanceDetails.types';

/** The current package: what is left (saffron when renewal is due), its use, payment and edits. */
export function BalanceDetails({ studentId, current, line, small }: BalanceDetailsProps) {
  const { color } = useTheme();
  const stale = [['students', studentId], pathKey('/subscriptions')];
  return (
    <>
      <AppText
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.lg,
          lineHeight: type.lineHeight(type.size.lg),
          color: line.alert ? color.act : color.ink,
        }}
      >
        {line.label}
      </AppText>
      <AppText style={small}>{`${packageName(current)} · ${usedOf(current)}`}</AppText>
      <AppText style={small}>{paidLine(current)}</AppText>
      {cancelOffered(current) ? (
        <CancelPackage
          subscriptionId={current.id}
          cancel={(body) =>
            call({
              method: 'POST',
              path: routePath(subscriptionRoutes.cancel, { id: current.id }),
              body,
            })
          }
          stale={stale}
        />
      ) : null}
      <UsedBeforeEdit sub={current} stale={stale} />
      <StartDateEdit sub={current} stale={stale} />
    </>
  );
}
