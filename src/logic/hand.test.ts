import { describe, expect, it } from 'vitest';
import { handPoint } from './hand';

describe('handPoint', () => {
  const offset = { x: 16, y: -4 };

  it('is in front of him on the side he faces', () => {
    expect(handPoint({ x: 100, y: 100 }, false, offset)).toEqual({ x: 116, y: 96 });
  });

  it('mirrors when he faces left', () => {
    expect(handPoint({ x: 100, y: 100 }, true, offset)).toEqual({ x: 84, y: 96 });
  });
});
