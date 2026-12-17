/**
 * 44px on phones (docs/07 §4 touch floor), 34px from 640px. Shared with icon *links* (wa.me).
 * Size overrides pass both steps, e.g. `size-11 sm:size-7`.
 */
export const iconButtonClass =
  'grid size-11 shrink-0 place-items-center rounded-md text-ink-3 transition-colors duration-(--duration-press) hover:bg-sunk hover:text-ink sm:size-[34px] pointer-coarse:size-11';
