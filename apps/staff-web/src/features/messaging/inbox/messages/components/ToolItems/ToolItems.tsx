import { Icon } from '@ab/web-kit';
import type { ToolItemsProps } from './ToolItems.types';
import { shownTools } from './tool-items';

/** The copy, forward and download buttons of the bubble menu, in that order. */
export function ToolItems(props: ToolItemsProps) {
  return (
    <>
      {shownTools(props).map((tool) => (
        <button
          key={tool.key}
          type="button"
          aria-label={tool.label}
          onClick={props.pick(tool.run)}
          className={props.className}
        >
          <Icon name={tool.icon} className="text-ink-3" />
          {tool.text}
        </button>
      ))}
    </>
  );
}
