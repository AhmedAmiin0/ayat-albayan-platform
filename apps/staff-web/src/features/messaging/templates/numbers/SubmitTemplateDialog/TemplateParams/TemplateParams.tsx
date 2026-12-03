import { Ltr, t } from '@ab/web-kit';
import { PARAM_NAMES } from './param-names';
import type { TemplateParamsProps } from './TemplateParams.types';

/** Each variable as its {{n}} slot and the name the composer shows for it. */
export function TemplateParams({ params }: TemplateParamsProps) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs font-semibold text-ink-3">{t.templates.params}</dt>
      <dd className="flex flex-wrap gap-x-4 gap-y-1">
        {params.length === 0 && '—'}
        {params.map((p, i) => (
          <span key={p}>
            <Ltr>{`{{${i + 1}}}`}</Ltr> {PARAM_NAMES[p] ?? p}
          </span>
        ))}
      </dd>
    </div>
  );
}
