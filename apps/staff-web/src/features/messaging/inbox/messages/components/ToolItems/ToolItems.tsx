import { Icon } from '@ab/web-kit';
import type { ToolItemsProps } from './ToolItems.types';
import { toolItems } from './tool-items';

/** The copy, forward and download buttons of the bubble menu, in that order. */
export function ToolItems(props: ToolItemsProps) {
  const shown = toolItems(props).filter((tool) => tool.shown);
  return (
    <>
      {shown.map((tool) => (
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
