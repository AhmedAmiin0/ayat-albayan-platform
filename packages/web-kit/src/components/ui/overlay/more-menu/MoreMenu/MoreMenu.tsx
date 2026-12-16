import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { iconButtonClass } from '@ab/web-kit/components/ui/form/IconButton';
import type { MoreMenuProps } from './MoreMenu.types';
import { useMoreMenu } from './use-more-menu';

export function MoreMenu({ children, label = t.common.more }: MoreMenuProps) {
  const m = useMoreMenu();
  return (
    <div ref={m.box} className="relative">
      <button
        ref={m.trigger}
        type="button"
        aria-label={label}
        aria-expanded={m.open}
        onClick={m.toggle}
        className={`${iconButtonClass} border border-rule-strong text-ink`}
      >
        <Icon name="more" />
      </button>
      {/* Always mounted, hidden while closed: an action's own state (a pending export, a dialog
          it opened) outlives the menu closing on the pick. */}
      <div
        ref={m.panel}
        hidden={!m.open}
        onClick={m.onPanelClick}
        className="absolute end-0 top-full z-30 mt-1.5 grid w-max max-w-[calc(100vw-2rem)] min-w-48 gap-1 rounded-md border border-rule bg-card p-1.5 shadow-pop [&>*]:w-full [&>*]:justify-start [&[hidden]]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
