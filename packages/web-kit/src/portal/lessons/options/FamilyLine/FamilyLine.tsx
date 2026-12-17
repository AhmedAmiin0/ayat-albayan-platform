import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ConfirmedLine } from './ConfirmedLine';
import type { FamilyLineProps } from './FamilyLine.types';
import { useFamilyLine } from './use-family-line';

export function FamilyLine(props: FamilyLineProps) {
  const { view } = useFamilyLine(props);
  if (view.kind === 'confirmed') return <ConfirmedLine {...props} />;
  if (view.kind === 'text') return <p className="text-sm text-ink-2">{view.text}</p>;
  return (
    <div className="grid gap-0.5 text-sm">
      <p className="font-semibold">{view.line}</p>
      <p className="text-ink-2">{t.portal.actions.staysNote}</p>
    </div>
  );
}
