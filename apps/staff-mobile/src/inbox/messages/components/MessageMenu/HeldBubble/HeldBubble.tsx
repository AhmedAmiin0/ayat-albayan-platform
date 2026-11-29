import { BubbleShell, type, useTheme } from '@ab/mobile-kit';
import { ContentText } from '@/core/ui/primitives/ContentText';

interface HeldBubbleProps {
  ours: boolean;
  quote: string;
}

/** The held message's copy, on its own side, so the menu never hides what it acts on. */
export function HeldBubble({ ours, quote }: HeldBubbleProps) {
  const { color } = useTheme();
  return (
    <BubbleShell ours={ours} testID="held-message">
      <ContentText
        source={quote}
        numberOfLines={6}
        style={{ fontFamily: type.ui[400], fontSize: type.size.sm, color: color.ink }}
      >
        {quote}
      </ContentText>
    </BubbleShell>
  );
}
