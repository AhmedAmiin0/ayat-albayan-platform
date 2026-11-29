import { Fragment, useSyncExternalStore } from 'react';
import { cn } from '@ab/web-kit/lib/utils';
import { tabKeyDown } from './tab-keys';
import type { TabsProps } from './tabs.types';
import { TabButton } from './TabButton';

/** The ids of one tab and its panel under an `idPrefix`: `id={panel} aria-labelledby={tab}`. */
export function tabIds(prefix: string, value: string): { tab: string; panel: string } {
  return { tab: `${prefix}-tab-${value}`, panel: `${prefix}-panel-${value}` };
}

// The vertical fihris is a chip row below `shell:` (56.25rem), so say so to assistive tech.
const WIDE = '(min-width: 56.25rem)';
const hasMedia = () => typeof matchMedia === 'function';
function subscribe(onChange: () => void): () => void {
  if (!hasMedia()) return () => undefined;
  const query = matchMedia(WIDE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
const isWide = () => !hasMedia() || matchMedia(WIDE).matches;

/** role=tablist filter/tab strip. Arrow keys move along the reading direction (RTL aware). */
export function Tabs<V extends string>({
  label,
  tabs,
  value,
  onChange,
  orientation = 'horizontal',
  className,
  idPrefix,
  followSelected = orientation === 'horizontal',
}: TabsProps<V>) {
  const vertical = orientation === 'vertical';
  const wide = useSyncExternalStore(subscribe, isWide);
  const onKeyDown = tabKeyDown(
    tabs.map((tab) => tab.value),
    value,
    onChange,
  );

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation={vertical && wide ? 'vertical' : 'horizontal'}
      onKeyDown={onKeyDown}
      className={cn(
        'flex overflow-x-auto',
        vertical
          ? '-m-1 gap-1.5 p-1 shell:flex-col shell:gap-px shell:self-start' // p-1: room for the focus ring
          : 'mb-5 gap-0 border-b border-rule sm:gap-1',
        className,
      )}
    >
      {tabs.map((tab) => (
        <Fragment key={tab.value}>
          {vertical && tab.separatorBefore && (
            <hr aria-hidden="true" className="my-1.5 hidden border-rule shell:block" />
          )}
          <TabButton
            tab={tab}
            selected={tab.value === value}
            orientation={orientation}
            ids={idPrefix === undefined ? undefined : tabIds(idPrefix, tab.value)}
            follow={followSelected}
            onChange={onChange}
          />
        </Fragment>
      ))}
    </div>
  );
}
