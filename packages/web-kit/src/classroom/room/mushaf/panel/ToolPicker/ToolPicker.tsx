import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import { TOOL_SWATCH } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import type { ToolPickerProps } from './ToolPicker.types';
import { useToolPicker } from './use-tool-picker';

/** One pressed tool at a time; the pressed one carries a border and weight, not colour alone. */
export function ToolPicker(props: ToolPickerProps) {
  const { tools, picked } = useToolPicker(props);
  if (tools.length === 0) return null;
  return (
    <div role="group" aria-label={roomWords(props.room).tools.title} className="grid gap-2">
      {tools.map((tool) => (
        <Button
          key={tool}
          type="button"
          variant="secondary"
          aria-pressed={tool === picked}
          data-testid={`mushaf-tool-${tool}`}
          className="min-h-11 justify-start font-normal aria-pressed:border-2 aria-pressed:border-lapis aria-pressed:bg-lapis-wash aria-pressed:font-semibold"
          onClick={() => props.pen.pick(tool)}
        >
          <span
            aria-hidden="true"
            className={cn('size-4 shrink-0 rounded-xs border-b-2', TOOL_SWATCH[tool])}
          />
          {t.mushaf.tools[tool]}
        </Button>
      ))}
    </div>
  );
}
