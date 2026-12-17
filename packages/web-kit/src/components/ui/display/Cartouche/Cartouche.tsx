import { cn } from '@ab/web-kit/lib/utils';
import type { CartoucheProps } from './Cartouche.types';

// The screen title (docs/07 §5): exactly one per screen, holding the screen title (or the entity
// name on a profile). A plain bold heading in the UI face, no surah-header caps, frame or wash.
export function Cartouche({ children, as: Heading = 'h1', className }: CartoucheProps) {
  return (
    <Heading
      className={cn(
        'min-w-0 max-w-full shrink-0 font-display text-[22px] leading-[1.4] font-bold text-ink sm:text-[26px]',
        className,
      )}
    >
      {children}
    </Heading>
  );
}
