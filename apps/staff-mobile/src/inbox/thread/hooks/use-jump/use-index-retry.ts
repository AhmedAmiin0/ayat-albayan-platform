import { type RefObject, useRef } from 'react';
import type { FlatList } from 'react-native';
import type { IndexFailed } from './use-jump.types';

/** A row not laid out yet: jump near it by the average row height, then once more exactly. */
export function useIndexRetry<T>(list: RefObject<FlatList<T> | null>) {
  const retried = useRef(false);
  const reset = () => {
    retried.current = false;
  };
  const onScrollToIndexFailed = ({ index, averageItemLength }: IndexFailed) => {
    list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
    if (retried.current) return;
    retried.current = true;
    setTimeout(
      () => list.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 }),
      120,
    );
  };
  return { reset, onScrollToIndexFailed };
}
