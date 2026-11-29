import { CURRENCY_ISOS } from '@ab/money';
import { Input, TimeZoneSelect } from '@ab/web-kit';
import { CodeSelect } from '@/features/platform/settings/registry-form/RegistryField/CodeSelect';
import type { PickedControlProps } from './PickedControl.types';

export function PickedControl({ control, def, value, onValue }: PickedControlProps) {
  if (def.type === 'enum') {
    return <CodeSelect control={control} value={value} options={def.options} onValue={onValue} />;
  }
  if (def.type === 'currency') {
    return <CodeSelect control={control} value={value} options={CURRENCY_ISOS} onValue={onValue} />;
  }
  if (def.type === 'tz') {
    return <TimeZoneSelect {...control} className="w-[260px]" value={value} onValue={onValue} />;
  }
  return (
    <Input
      {...control}
      dir={def.type === 'e164' ? 'ltr' : undefined}
      className="w-[220px]"
      value={value}
      onChange={(e) => onValue(e.target.value)}
    />
  );
}
