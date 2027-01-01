import { Button } from '@ab/mobile-kit';
import type { SaveNumberProps } from './SaveNumber.types';
import { useSaveNumber } from './use-save-number';

/** Admin and sales: one press makes the number of a chat the academy started a lead. */
export function SaveNumber(props: SaveNumberProps) {
  const number = useSaveNumber(props);
  if (!number.shown) return null;
  return (
    <Button variant="secondary" label={number.label} busy={number.saving} onPress={number.save} />
  );
}
