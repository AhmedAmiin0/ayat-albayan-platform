import { Ltr, t } from '@ab/web-kit';
import type { TemplateButtonsProps } from './TemplateButtons.types';

/** A URL button shows its text and the exact link; a reply button only its text. */
export function TemplateButtons({ buttons }: TemplateButtonsProps) {
  if (buttons.length === 0) return null;
  return (
    <div className="grid gap-1">
      <dt className="text-xs font-semibold text-ink-3">{t.templates.buttons}</dt>
      <dd className="flex flex-wrap gap-x-3 gap-y-1">
        {buttons.map((b) =>
          b.type === 'url' ? (
            <span key={b.url}>
              {b.text ? `${b.text}: ` : ''}
              <Ltr>{b.url}</Ltr>
            </span>
          ) : (
            <span key={b.text}>{b.text}</span>
          ),
        )}
      </dd>
    </div>
  );
}
