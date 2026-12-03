import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { BOARD_SIZE } from '@ab/web-kit/classroom/board/model/model';
import type { WhiteboardProps } from './Whiteboard.types';
import { useWhiteboard } from './use-whiteboard';

/**
 * The board canvas: a fixed 1600×900 drawing scaled to fit its box at 16:9 (so every screen sees
 * the same picture), repainted on every change. Pointer events cover mouse, pen and touch.
 */
export function Whiteboard({ board, canvasRef }: WhiteboardProps) {
  const { down, move, up } = useWhiteboard({ board, canvasRef });

  return (
    <div className="grid size-full min-h-0 place-items-center [container-type:size]">
      <canvas
        ref={canvasRef}
        width={BOARD_SIZE.width}
        height={BOARD_SIZE.height}
        role="img"
        aria-label={t.classroom.board.title}
        data-can-draw={board.canDraw}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        className={cn(
          'aspect-video w-[min(100cqw,calc(100cqh*16/9))] touch-none rounded-md border border-rule-strong bg-raised shadow-page',
          board.canDraw ? 'cursor-crosshair' : 'cursor-default',
        )}
      />
    </div>
  );
}
