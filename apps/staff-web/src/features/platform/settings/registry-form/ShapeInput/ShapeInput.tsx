import { controlClass, Input, t, cn } from '@ab/web-kit';
import { str, shapeId } from '@/features/platform/settings/registry-form/settings-form';
import type { ShapeInputProps } from './ShapeInput.types';

export function ShapeInput({ rowId, field, shape: f, invalid, state }: ShapeInputProps) {
  const fid = shapeId(field, f.name);
  const label = t.config.fields[f.name as keyof typeof t.config.fields];
  const common = {
    id: `${rowId}-${f.name}`,
    'aria-invalid': invalid ? (true as const) : undefined,
    value: str(state.form, fid),
    dir: f.kind === 'string' || f.name === 'en' ? ('ltr' as const) : ('rtl' as const),
  };
  return (
    <div className={cn('grid gap-1', f.kind === 'text' && 'sm:col-span-2')}>
      <label htmlFor={common.id} className="text-xs text-ink-2">
        {label}
      </label>
      {f.kind === 'text' ? (
        <textarea
          {...common}
          onChange={(e) => state.set({ [fid]: e.target.value })}
          rows={3}
          className={cn(controlClass, 'py-2')}
        />
      ) : (
        <Input {...common} onChange={(e) => state.set({ [fid]: e.target.value })} />
      )}
    </div>
  );
}
