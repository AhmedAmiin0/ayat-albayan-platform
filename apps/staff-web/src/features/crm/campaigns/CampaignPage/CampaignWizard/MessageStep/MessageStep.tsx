import { Field, FormAlert, QueryState, Select, t } from '@ab/web-kit';
import type { StepProps } from '@/features/crm/campaigns/CampaignPage/CampaignWizard/CampaignWizard.types';
import { PaceFields } from './PaceFields';
import { SlotField } from './SlotField';
import { useMessageStep } from './use-message-step';

/** The approved marketing template and its values (the Broadcast board's message step). */
export function MessageStep(props: StepProps) {
  const v = useMessageStep(props);
  return (
    <QueryState
      query={v.templates}
      rows={3}
      isEmpty={v.noTemplates}
      empty={<FormAlert>{t.crm.campaigns.message.noTemplate}</FormAlert>}
    >
      {() => (
        <div className="grid gap-5">
          <Field label={t.crm.campaigns.message.template}>
            {(c) => (
              <Select {...c} value={v.templateKey} onChange={(e) => v.pickTemplate(e.target.value)}>
                <option value="" />
                {v.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {v.template && (
            <p className="whitespace-pre-line rounded-md bg-sunk p-3 text-sm">{v.template.body}</p>
          )}
          {v.slots.map((s) => (
            <SlotField
              key={s.slot}
              slot={s.slot}
              label={s.label}
              value={s.value}
              text={s.text}
              sources={v.sources}
              hasDigit={v.digitIn(s.value)}
              onSource={(source) => v.pickSource(s.slot, source)}
              onText={(text) => v.typeValue(s.slot, text)}
            />
          ))}
          <PaceFields perMinute={v.pace.per_minute} dayCap={v.pace.day_cap} onPace={v.setPace} />
        </div>
      )}
    </QueryState>
  );
}
