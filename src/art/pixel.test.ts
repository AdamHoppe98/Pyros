import { describe, expect, it } from 'vitest';
import { circleGrid, layer, mirror, outline, recolor, replaceRows, shiftDown, shiftRight, swapChars, validateArt, type PixelArt } from './pixel';

describe('layer', () => {
  it('draws the top frame over the base, keeping the base where the top is transparent', () => {
    expect(layer(['aaa', 'aaa'], ['.b.', '...'])).toEqual(['aba', 'aaa']);
  });

  it('may only cover the top rows', () => {
    expect(layer(['aa', 'aa', 'aa'], ['bb'])).toEqual(['bb', 'aa', 'aa']);
  });

  it('can be placed at an offset, clipped to the base', () => {
    expect(layer(['aaa', 'aaa', 'aaa'], ['bb', 'bb'], 2, 1)).toEqual(['aaa', 'aab', 'aab']);
  });
});

describe('validateArt', () => {
  it('accepts frames of equal size whose characters are all in the palette', () => {
    const art: PixelArt = { palette: { a: 0xff0000 }, frames: [['a.', '.a'], ['..', 'aa']] };
    expect(validateArt(art)).toEqual([]);
  });

  it('reports ragged rows, frames of different size and unknown characters', () => {
    const art: PixelArt = { palette: { a: 1 }, frames: [['a.', 'a'], ['ab', 'aa', 'aa']] };
    const errors = validateArt(art);
    expect(errors.some((e) => e.includes('row 1'))).toBe(true);
    expect(errors.some((e) => e.includes('size'))).toBe(true);
    expect(errors.some((e) => e.includes("'b'"))).toBe(true);
  });
});

describe('frame helpers', () => {
  it('mirror makes a symmetric frame from its left half', () => {
    expect(mirror(['ab', 'c.'])).toEqual(['abba', 'c..c']);
  });

  it('swapChars swaps characters both ways at once', () => {
    expect(swapChars(['fF.'], { f: 'F', F: 'f' })).toEqual(['Ff.']);
  });

  it('replaceRows replaces only the given rows', () => {
    expect(replaceRows(['aa', 'bb', 'cc'], { 2: 'dd' })).toEqual(['aa', 'bb', 'dd']);
  });

  it('shiftDown moves everything down one row, filling the top with transparency', () => {
    expect(shiftDown(['ab', 'cd'])).toEqual(['..', 'ab']);
  });

  it('circleGrid draws filled concentric circles', () => {
    const g = circleGrid(5, [{ radius: 2.5, char: 'o' }, { radius: 1, char: 'i' }]);
    expect(g).toHaveLength(5);
    expect(g[2]![2]).toBe('i');
    expect(g[2]![0]).toBe('o');
    expect(g[0]![0]).toBe('.');
  });
});

describe('recolor', () => {
  it('keeps the shape and replaces palette colours', () => {
    const art: PixelArt = { palette: { a: 1, b: 2 }, frames: [['ab']] };
    expect(recolor(art, { b: 9 })).toEqual({ palette: { a: 1, b: 9 }, frames: [['ab']] });
  });
});

describe('outline', () => {
  it('adds a border of the given character around the shape, growing the frame by 1 on each side', () => {
    expect(outline(['a'], 'k')).toEqual(['kkk', 'kak', 'kkk']);
  });

  it('only draws the border on empty pixels next to the shape (also diagonally)', () => {
    expect(outline(['a.', '..'], 'k')).toEqual(['kkk.', 'kak.', 'kkk.', '....']);
  });
});

describe('shiftRight', () => {
  it('moves the given rows right, dropping pixels at the edge', () => {
    expect(shiftRight(['ab.', 'cd.', 'ef.'], 0, 1, 1)).toEqual(['.ab', '.cd', 'ef.']);
  });
});
