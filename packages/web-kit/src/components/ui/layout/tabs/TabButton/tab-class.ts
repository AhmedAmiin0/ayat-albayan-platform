// 44px touch targets below the `shell:` breakpoint (docs/07 §4).
export const tabClass = {
  horizontal:
    '-mb-px min-h-11 shrink-0 whitespace-nowrap border-b-2 border-transparent px-2.5 pt-2 pb-2.5 sm:px-3.5 font-medium text-ink-2 transition-[color,border-color] duration-200 ease-out hover:text-ink aria-selected:border-lapis aria-selected:font-semibold aria-selected:text-ink',
  vertical:
    'flex min-h-11 items-center gap-1.5 whitespace-nowrap shell:min-h-0 shell:items-baseline rounded-sm border border-rule px-2.5 py-[7px] text-xs text-ink-2 hover:bg-sunk transition-colors duration-150 ease-out aria-selected:bg-accent aria-selected:font-semibold aria-selected:text-ink shell:border-transparent',
};
