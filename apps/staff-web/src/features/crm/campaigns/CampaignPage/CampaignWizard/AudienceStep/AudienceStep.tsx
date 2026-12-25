import { Field, Input, RadioChips, t } from '@ab/web-kit';
import type { StepProps } from '@/features/crm/campaigns/CampaignPage/CampaignWizard/CampaignWizard.types';
import { AudienceTicks } from './AudienceTicks';
import { FilterPicks } from './FilterPicks';
import { useAudienceStep } from './use-audience-step';

/** Its name and who receives it (the BroadcastAudience board): one source, then the ticks. */
export function AudienceStep(props: StepProps) {
  const v = useAudienceStep(props);
  return (
    <div className="grid gap-5">
      <Field label={t.crm.campaigns.name}>
        {(c) => (
          <Input {...c} value={props.draft.name} onChange={(e) => v.rename(e.target.value)} />
        )}
      </Field>
      <RadioChips
        name="source"
        legend={t.crm.campaigns.audience.source}
        options={v.kinds}
        value={v.kind}
        onChange={v.pick}
      />
      {v.kind === 'group' && (
        <RadioChips
          name="group"
          legend={t.crm.campaigns.audience.group}
          options={v.groups}
          value={v.group}
          onChange={v.pickGroup}
        />
      )}
      {v.kind === 'view' && (
        <RadioChips
          name="view"
          legend={t.crm.campaigns.audience.view}
          options={v.views}
          value={v.view}
          onChange={v.pickView}
        />
      )}
      {v.picked && <p className="text-sm text-ink-2">{v.picked}</p>}
      {v.kind === 'filter' && (
        <FilterPicks tags={v.tags} anyOf={v.anyOf} noneOf={v.noneOf} onToggle={v.toggleTag} />
      )}
      <AudienceTicks
        families={v.include.families}
        neverWrote={v.include.never_wrote}
        onTick={v.tick}
      />
    </div>
  );
}
