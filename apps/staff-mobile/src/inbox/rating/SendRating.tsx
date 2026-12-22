import { templateCatalogRoutes, type ThreadView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import {
  usePermissions,
  t,
  pathKey,
  type,
  useTheme,
  AppText,
  Button,
  ErrorLine,
} from '@ab/mobile-kit';
import { adminTemplates } from '@/inbox/composer/templates';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { RatingSend } from './rating-send.types';
import { ratingApproved, ratingDone, ratingError } from './rating-words';

/** The confirm and the result; the send itself, and its request id, belong to the chat (`send`). */
export function SendRating({
  thread,
  send,
}: {
  thread: Pick<ThreadView, 'phone_e164' | 'guardian_id' | 'display_name'>;
  send: RatingSend;
}) {
  const { color } = useTheme();
  const allowed = usePermissions()('feedback.write');
  const guardian = !!thread.guardian_id && allowed;
  const [asking, setAsking] = useState(false);
  const templates = useQuery({
    queryKey: pathKey(templateCatalogRoutes.list.path),
    queryFn: adminTemplates.list,
    enabled: guardian,
  });
  if (!guardian) return null;
  const approved = ratingApproved(templates.data);
  const done = ratingDone(send.row);
  // A send still running when the sheet was closed and opened again shows its busy confirm.
  const confirming = (asking || send.pending) && !done && !send.error;
  const out = !!done && !done.error;
  const note = { fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink2 };
  const name = thread.display_name ?? thread.phone_e164;
  return (
    <View style={{ gap: 4 }}>
      {confirming ? (
        <InlineConfirm
          message={t.mobileLeads.ratingConfirm.replace('{name}', name)}
          confirmLabel={send.pending ? t.inbox.rating.sending : t.inbox.rating.send}
          busy={send.pending}
          onConfirm={send.send}
          onCancel={() => !send.pending && setAsking(false)}
        />
      ) : (
        <Button
          variant="secondary"
          label={t.inbox.rating.send}
          disabled={!approved || out}
          onPress={() => {
            send.reset();
            setAsking(true);
          }}
        />
      )}
      {templates.isSuccess && !approved ? (
        <AppText style={note}>{t.inbox.rating.notApproved}</AppText>
      ) : null}
      {templates.isError ? <ErrorLine message={t.mobileLeads.ratingTemplatesFailed} /> : null}
      {approved && !done ? <AppText style={note}>{t.mobileLeads.ratingHint}</AppText> : null}
      {done && !done.error ? (
        <AppText accessibilityLiveRegion="polite" style={note}>
          {done.text}
        </AppText>
      ) : null}
      {done?.error ? <ErrorLine message={done.text} /> : null}
      {send.error ? <ErrorLine message={ratingError(send.error)} /> : null}
    </View>
  );
}
