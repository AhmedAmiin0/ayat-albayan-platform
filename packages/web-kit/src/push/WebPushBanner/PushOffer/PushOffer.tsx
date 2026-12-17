import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { PushOfferProps } from './PushOffer.types';

export function PushOffer({ busy, failed, onEnable, onLater }: PushOfferProps) {
  return (
    <section
      aria-label={t.bell.push.banner.label}
      className="flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-lapis-wash
      px-3 py-2.5"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-lapis">
        <Icon name="bell" />
      </span>
      <div className="grid min-w-0 flex-1 basis-48 gap-1">
        <p className="text-sm text-pretty text-ink">{t.bell.push.banner.body}</p>
        {failed && (
          <p role="alert" className="text-xs text-danger">
            {t.bell.push.failed}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" disabled={busy} onClick={onEnable}>
          {busy ? t.bell.push.working : t.bell.push.banner.enable}
        </Button>
        <Button type="button" variant="secondary" onClick={onLater}>
          {t.bell.push.banner.later}
        </Button>
      </div>
    </section>
  );
}
