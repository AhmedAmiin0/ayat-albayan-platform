import { useRef } from 'react';
import { useFitHeight } from '@ab/web-kit/components/channel/composer/use-fit-height';
import type { GrowingFieldProps } from './GrowingField.types';
import { fitHeight, passRef } from './growing-field.helpers';

type Options = Pick<GrowingFieldProps, 'ref' | 'value' | 'onInput'>;
type InputArg = Parameters<NonNullable<GrowingFieldProps['onInput']>>[0];

/** The box's own ref (handed on to the caller's) and its height kept to its text. */
export function useGrowingField({ ref, value, onInput }: Options) {
  const box = useRef<HTMLTextAreaElement | null>(null);
  useFitHeight(box, value);
  const setRef = (el: HTMLTextAreaElement | null) => {
    box.current = el;
    passRef(ref, el);
  };
  const input = (e: InputArg) => {
    fitHeight(e.currentTarget);
    onInput?.(e);
  };
  return { setRef, onInput: input };
}
