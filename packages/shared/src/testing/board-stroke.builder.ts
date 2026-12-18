import type { Stroke } from '../schedule/board/board-messages.schemas';

// A whiteboard stroke for the web, phone and logic tests: a short ink line by `me` unless a test
// names the author, the points or the eraser.

const BASE: Stroke = {
  id: 's1',
  by: 'me',
  color: 'ink',
  width: 0.004,
  erase: false,
  pts: [0.1, 0.1],
};

export class StrokeBuilder {
  private stroke: Stroke = BASE;

  id(id: string): this {
    this.stroke = { ...this.stroke, id };
    return this;
  }

  by(by: string): this {
    this.stroke = { ...this.stroke, by };
    return this;
  }

  pts(pts: number[]): this {
    this.stroke = { ...this.stroke, pts };
    return this;
  }

  /** `n` points spread over the board, as a long drawing makes. */
  long(n: number): this {
    return this.pts(Array.from({ length: n * 2 }, (_, i) => (i % 10) / 10));
  }

  color(color: Stroke['color']): this {
    this.stroke = { ...this.stroke, color };
    return this;
  }

  eraser(): this {
    this.stroke = { ...this.stroke, erase: true, width: 0.03 };
    return this;
  }

  build(): Stroke {
    return { ...this.stroke, pts: [...this.stroke.pts] };
  }
}

export const aStroke = (): StrokeBuilder => new StrokeBuilder();
