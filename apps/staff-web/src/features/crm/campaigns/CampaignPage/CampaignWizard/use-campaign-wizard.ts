import { useState } from 'react';
import { broadcastErrorText } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { campaignWrites, useCampaignWrite } from '@/features/crm/campaigns/api';
import type { CampaignDraft, CampaignWizardProps } from './CampaignWizard.types';

const STEPS = ['audience', 'message', 'review'] as const;

const draftOf = ({ campaign: c }: CampaignWizardProps): CampaignDraft => ({
  name: c.name,
  audience: c.audience,
  template_key: c.template_key,
  params: c.params,
  per_minute: c.per_minute,
  day_cap: c.day_cap,
});

/** The three steps: each «التالي» saves the draft at its version; the review reads it back. */
export function useCampaignWizard(props: CampaignWizardProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => draftOf(props));
  const [saved, setSaved] = useState(0);
  const save = useCampaignWrite(campaignWrites.patch);
  const { campaign } = props;
  // The refetch after a save can come later than the next press; the save's answer is newer.
  const version = Math.max(saved, campaign.version);
  const next = () =>
    save.mutate(
      { id: campaign.id, body: { version, ...draft } },
      {
        onSuccess: (answer) => {
          setSaved(answer.version);
          setStep((s) => Math.min(s + 1, STEPS.length - 1));
        },
      },
    );
  return {
    step: STEPS[step] ?? 'audience',
    index: step,
    labels: STEPS.map((key) => t.crm.campaigns.steps[key]),
    draft,
    change: (patch: Partial<CampaignDraft>) => setDraft((d) => ({ ...d, ...patch })),
    back: () => setStep((s) => Math.max(s - 1, 0)),
    next,
    saving: save.isPending,
    error: save.error ? broadcastErrorText(save.error, t.crm.campaigns) : null,
    first: step === 0,
  };
}
