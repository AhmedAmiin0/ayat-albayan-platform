import { RequiredMark } from '@ab/web-kit/components/ui/form/Label';
import type { RadioChipsProps } from './RadioChips.types';
import { chipClass, rowClass } from './radio-chips.helpers';

export function RadioChips<V extends string>(p: RadioChipsProps<V>) {
  return (
    <fieldset
      disabled={p.disabled}
      aria-invalid={p.invalid || undefined}
      aria-describedby={p.describedBy}
      className="grid gap-2"
    >
      <legend className={p.legendHidden === true ? 'sr-only' : 'mb-1.5 text-sm font-semibold'}>
        {p.legend}
        {p.required && <RequiredMark />}
      </legend>
      <div className={rowClass(p)}>
        {p.options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input
              type="radio"
              name={p.name}
              value={o.value}
              checked={p.value === o.value}
              disabled={o.disabled}
              onChange={() => p.onChange(o.value)}
              className="peer sr-only"
            />
            <span className={chipClass({ ...p, tone: o.tone, stacked: o.detail !== undefined })}>
              {o.label}
              {o.detail !== undefined && (
                // The space is its own text node: a name drops a child's leading space.
                <>
                  {' '}
                  <span className="text-xs font-normal">{o.detail}</span>
                </>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
