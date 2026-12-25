import {
  Button,
  ButtonRow,
  Cartouche,
  FormAlert,
  PageHead,
  StickyBar,
  t,
  WizardSteps,
} from '@ab/web-kit';
import type { CampaignWizardProps } from './CampaignWizard.types';
import { AudienceStep } from './AudienceStep';
import { MessageStep } from './MessageStep';
import { ReviewStep } from './ReviewStep';
import { useCampaignWizard } from './use-campaign-wizard';

/** Audience, message, review: one step on screen at a time, its actions in a sticky bar. */
export function CampaignWizard(props: CampaignWizardProps) {
  const v = useCampaignWizard(props);
  return (
    <>
      <PageHead>
        <Cartouche>{v.draft.name}</Cartouche>
      </PageHead>
      <WizardSteps labels={v.labels} current={v.index} stepOf={t.booking.stepOf} />
      {v.step === 'audience' && <AudienceStep draft={v.draft} onChange={v.change} />}
      {v.step === 'message' && <MessageStep draft={v.draft} onChange={v.change} />}
      {v.step === 'review' && <ReviewStep campaign={props.campaign} onBack={v.back} />}
      {v.error && <FormAlert>{v.error}</FormAlert>}
      {v.step !== 'review' && (
        <StickyBar>
          <ButtonRow>
            <Button variant="secondary" onClick={v.back} disabled={v.first}>
              {t.crm.campaigns.actions.back}
            </Button>
            <Button onClick={v.next} disabled={v.saving}>
              {t.crm.campaigns.actions.next}
            </Button>
          </ButtonRow>
        </StickyBar>
      )}
    </>
  );
}
