import { defaultMinSize, semantics } from '@expo/ui/jetpack-compose/modifiers';
import {
  accessibilityLabel,
  frame,
  lineLimit,
  scrollIndicators,
} from '@expo/ui/swift-ui/modifiers';
import { shape } from '../../../../../theme';

interface GrowingModifiers {
  label: string;
  /** The most lines the box shows before its text scrolls inside. */
  lines: number;
  /** One line's height inside the padding: the 44pt floor. */
  minHeight: number;
}

/**
 * SwiftUI's vertical TextField grows with no cap of its own; the line range stops it at the
 * tallest box, where it scrolls and keeps the caret in view, its indicator hidden.
 */
export function nativeGrowingModifiers({ label, lines, minHeight }: GrowingModifiers) {
  return [
    lineLimit({ min: 1, max: lines }),
    scrollIndicators('hidden', 'vertical'),
    accessibilityLabel(label),
    frame({ minHeight }),
    semantics({ contentDescription: label }),
    defaultMinSize({ minHeight: shape.control.touch }),
  ];
}
