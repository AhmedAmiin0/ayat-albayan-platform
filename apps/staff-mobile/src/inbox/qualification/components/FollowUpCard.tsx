import { useState } from 'react';
import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { Heading } from './Heading';
import { FollowUpLines } from './FollowUpLines';
import {
  saveErrorText,
  useFollowUpTotal,
  useLeadPatch,
  savePause,
  type LeadProfile,
} from '@/inbox/qualification/lib/queries';

const f = t.followUps;
const toggleLabel = (paused: boolean) => (paused ? f.resume : f.pause);

interface FollowUpCardProps {
  lead: LeadProfile;
  /** The lead's read got no answer: the pause stays as it is until the network is back. */
  offline: boolean;
}

/** R-LEAD-05: a lead who opted out of marketing needs a confirm before resuming. */
export function FollowUpCard({ lead, offline }: FollowUpCardProps) {
  const total = useFollowUpTotal();
  const pause = useLeadPatch(savePause);
  const [confirming, setConfirming] = useState(false);
  const paused = lead.follow_up_paused === true;
  const byLead = paused && lead.follow_up_paused_by === 'lead';
  const set = (value: boolean) =>
    pause.mutate(
      { id: lead.id, body: { paused: value } },
      { onSuccess: () => setConfirming(false) },
    );

  const action = confirming ? (
    <InlineConfirm
      message={f.resumeLeadConfirm}
      confirmLabel={pause.isPending ? t.common.saving : f.resumeLeadYes}
      busy={pause.isPending}
      onConfirm={() => set(false)}
      onCancel={() => setConfirming(false)}
    />
  ) : (
    <Button
      variant="secondary"
      label={pause.isPending ? t.common.saving : toggleLabel(paused)}
      busy={pause.isPending}
      onPress={() => (byLead ? setConfirming(true) : set(!paused))}
    />
  );

  return (
    <View style={{ gap: 6 }}>
      <Heading>{f.title}</Heading>
      <FollowUpLines lead={lead} total={total} />
      {offline ? null : action}
      {pause.isError ? <ErrorLine message={saveErrorText(pause.error)} /> : null}
      {pause.isSuccess ? <Note>{t.inbox.followUpSaved}</Note> : null}
    </View>
  );
}
