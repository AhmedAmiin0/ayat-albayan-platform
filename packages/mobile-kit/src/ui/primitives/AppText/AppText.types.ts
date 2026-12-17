import type { Ref } from 'react';
import type { Text, TextProps } from 'react-native';

/** The node behind an AppText (for focus moves), so callers never import Text themselves. */
export type AppTextNode = Text;

export type AppTextProps = TextProps & { ref?: Ref<AppTextNode> };
