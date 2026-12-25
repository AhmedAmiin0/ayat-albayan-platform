import type { BroadcastAudience, BroadcastDetail, BroadcastParams } from '@ab/shared';

export interface CampaignWizardProps {
  campaign: BroadcastDetail;
}

/** What the steps edit before it is saved as the draft. */
export interface CampaignDraft {
  name: string;
  audience: BroadcastAudience | null;
  template_key: string | null;
  params: BroadcastParams;
  per_minute: number;
  day_cap: number;
}

export interface StepProps {
  draft: CampaignDraft;
  onChange: (patch: Partial<CampaignDraft>) => void;
}
