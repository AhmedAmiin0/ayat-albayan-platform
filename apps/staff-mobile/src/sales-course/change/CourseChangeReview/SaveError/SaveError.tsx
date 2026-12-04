import { ConflictNotice } from '@/booking';
import { t, ErrorLine } from '@ab/mobile-kit';
import type { SaveErrorProps } from './SaveError.types';

export function SaveError({ failure, onChangeSlot }: SaveErrorProps) {
  if (!failure) return null;
  if (failure.kind === 'conflict') {
    return <ConflictNotice lines={failure.lines} onChangeSlot={onChangeSlot} />;
  }
  return <ErrorLine message={failure.kind === 'duplicate' ? t.common.error : failure.text} />;
}
