import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  drawn,
  LEAD,
  openStage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';
import { mouseOver } from '@ab/web-kit/classroom/room/slide/testing/mouse-over';
import {
  letGoBeside,
  pressAfterTap,
  pulledDown,
} from '@ab/web-kit/classroom/room/slide/testing/unmeant-presses';

const ROWS = [
  ['1:1:1', '1:1:2', '1:1:3'],
  ['1:2:1', '1:2:2', '1:2:3'],
];
const KEYS = ROWS.flat();
const marked = () => KEYS.filter((key) => word(key).dataset.mark === 'mistake');

async function aTeacher() {
  openStage({ me: LEAD });
  await drawn();
  return mouseOver(ROWS.map((row) => row.map(word)));
}

const CASES: [string, readonly string[], typeof pulledDown][] = [
  ['a press right after a tap: the tapped word alone', ['1:1:1'], pressAfterTap],
  ['a mouse pulled straight down: nothing', [], pulledDown],
  ['a press let go beside the page, then a drag into it: nothing', [], letGoBeside],
];

describe('only words the teacher meant are marked on the mushaf (docs/82 §5)', () => {
  it.each(CASES)('%s', async (_, meant, go) => {
    const mouse = await aTeacher();
    go(mouse);
    expect(marked()).toEqual(meant);
  });

  it.each(CASES)('the eraser, %s', async (_, meant, go) => {
    const mouse = await aTeacher();
    KEYS.forEach((key) => fireEvent.click(word(key)));
    fireEvent.click(screen.getByTestId('mushaf-tool-erase'));
    go(mouse);
    expect(marked()).toEqual(KEYS.filter((key) => !meant.includes(key)));
  });
});
