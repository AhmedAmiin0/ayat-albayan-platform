import { useServerNow } from '@ab/client-core';
import { type Href, Redirect, router, useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { View } from 'react-native';
import {
  useIsAdmin,
  t,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  Button,
} from '@ab/mobile-kit';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { Note } from '@/more';
import { doneNotes } from './done-notes';
import { STRIPE_FEATURE } from './flag';
import { useLinkByToken } from './link-api';
import { PaymentLinkItem } from './list/PaymentLinkItem';
import { useStripeOn } from './use-stripe';

const pl = t.paymentLinks;

interface LinkOutcomeProps {
  token: string;
  /** How Stripe came back: 'done' (wait for the webhook) or 'cancelled'. */
  r: string | undefined;
  /** '' (an admin) or '/sales': the tree of the student's file. */
  base: TreeBase;
}

function LinkOutcome({ token, r, base }: LinkOutcomeProps) {
  const result = useLinkByToken(token, r === 'done');
  const now = useServerNow();
  if (result.isError) return <ErrorState onRetry={() => void result.refetch()} />;
  if (result.data === undefined) return <Note>{t.common.loading}</Note>;
  const link = result.link;
  if (!link) return <EmptyState title={pl.pay.notFound} />;
  const { notes, stuck } = doneNotes({ r, status: link.status, timedOut: result.timedOut });
  return (
    <>
      {notes.map((note) => (
        <Note key={note}>{note}</Note>
      ))}
      {stuck ? (
        <Button variant="secondary" label={pl.mobile.refresh} onPress={result.retry} />
      ) : null}
      <View style={{ marginHorizontal: -16 }}>
        <PaymentLinkItem link={link} now={now} readOnly />
      </View>
      <Button
        variant="secondary"
        label={pl.mobile.openStudent}
        onPress={() => router.push(inTree(base, `/inbox/student/${link.student.id}` as Href))}
      />
    </>
  );
}

function DoneScreen() {
  const { token = '', r } = useLocalSearchParams<{ token?: string; r?: string }>();
  const on = useStripeOn();
  const base: TreeBase = useIsAdmin() ? '' : '/sales';
  // Back where she opened the link (the chat, or the link she made); after a cold start, her inbox.
  const back = () => backWithin(inTree(base, '/inbox'));
  return (
    <Screen scroll>
      <ScreenHeader title={pl.title} subtitle={pl.testBadge} />
      {on ? <LinkOutcome token={token} r={r} base={base} /> : null}
      <Button label={t.common.back} onPress={back} />
    </Screen>
  );
}

/**
 * /pay-done?token=…&r=done|cancelled (docs/30, a Stripe build only): where the pay page sends her
 * back after Stripe when the app opened the link. The result comes from our API only.
 * Any other build asks nothing and goes to its start (never a blank root screen with no way back).
 */
export function PaymentDoneScreen() {
  return STRIPE_FEATURE ? <DoneScreen /> : <Redirect href="/" />;
}
