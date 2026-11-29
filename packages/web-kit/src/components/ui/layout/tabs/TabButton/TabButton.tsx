import { keepInStrip } from '@ab/web-kit/components/ui/layout/tab-parts/TabParts';
import { tabClass } from './tab-class';
import { TabTail } from './TabTail';
import type { TabButtonProps } from './TabButton.types';

/** One role=tab button: its label, badge and count (with the fihris' dotted leader). */
export function TabButton<V extends string>(p: TabButtonProps<V>) {
  const { tab, selected, ids } = p;
  return (
    <button
      type="button"
      role="tab"
      ref={p.follow && selected ? keepInStrip : undefined}
      aria-label={tab.ariaLabel}
      id={ids?.tab}
      aria-controls={selected ? ids?.panel : undefined}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => p.onChange(tab.value)}
      className={tabClass[p.orientation]}
    >
      {tab.label}
      <TabTail badge={tab.badge} count={tab.count} vertical={p.orientation === 'vertical'} />
    </button>
  );
}
