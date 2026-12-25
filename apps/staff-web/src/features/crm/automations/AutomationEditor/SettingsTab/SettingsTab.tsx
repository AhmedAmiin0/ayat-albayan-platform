import { Checkbox, Field, Input, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { SettingsTabProps } from './SettingsTab.types';
import { TriggerFields } from './TriggerFields';
import { useSettingsTab } from './use-settings-tab';

/** Name, the start, the sending number, once per client and whether families are included. */
export function SettingsTab(props: SettingsTabProps) {
  const v = useSettingsTab(props);
  if (v.draft === null) return null;
  return (
    <div className="grid max-w-xl gap-3">
      <Field label={t.crm.automations.name}>
        {(control) => (
          <Input {...control} value={v.draft?.name ?? ''} onChange={v.setName} maxLength={80} />
        )}
      </Field>
      <TriggerFields trigger={v.draft.trigger} onChange={v.setTrigger} />
      <PickSelect
        label={t.crm.automations.sender}
        value={v.draft.sender_key ?? ''}
        options={v.numbers}
        onPick={v.setSender}
      />
      <Checkbox label={t.crm.automations.once} checked={v.draft.once} onCheckedChange={v.setOnce} />
      <Checkbox
        label={t.crm.automations.includeFamilies}
        checked={v.draft.include_families}
        onCheckedChange={v.setFamilies}
      />
    </div>
  );
}
