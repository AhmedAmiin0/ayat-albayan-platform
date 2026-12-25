// docs/73 and docs/74 feature tests: the shared pages' reducers, permissions, sync merges and
// stores, which decide what every participant sees.
import { mutationConfig, NO_LOGIC } from '@ab/testing/stryker';

const MUSHAF = 'src/teaching/lesson-room/mushaf';
const BOOKS = 'src/teaching/lesson-room/books';

export default mutationConfig({
  mutate: [
    `${MUSHAF}/model/*.ts`,
    `${MUSHAF}/store/{mushaf-store,mushaf-local,mushaf-selectors}.ts`,
    `${BOOKS}/model/*.ts`,
    `${BOOKS}/store/{book-store,book-selectors}.ts`,
    ...NO_LOGIC,
  ],
  vitest: { configFile: 'vitest.mutation.config.mts', related: false },
});
