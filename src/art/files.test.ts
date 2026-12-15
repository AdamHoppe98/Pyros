import { describe, expect, it } from 'vitest';
import { fileFrameCount, fileFrameWidth, fileKeyFromPath, fileScale, framesAvailable, isColorKey } from './files';

describe('fileKeyFromPath', () => {
  it('uses the file name without folder or extension', () => {
    expect(fileKeyFromPath('/assets/sprites/monsters/monster-imp.png')).toBe('monster-imp');
    expect(fileKeyFromPath('/assets/sprites/player.PNG')).toBe('player');
  });
});

describe('fileFrameWidth', () => {
  it('splits a strip into equal frames side by side', () => {
    expect(fileFrameWidth(192, 6)).toBe(32);
  });

  it('refuses a strip that does not split evenly', () => {
    expect(fileFrameWidth(100, 6)).toBeNull();
  });
});

describe('fileScale', () => {
  it('scales a file drawn at art size up to the on-screen size', () => {
    // Mage: 16×16 art shown at 32×32.
    expect(fileScale(16, 16, { w: 32, h: 32 }, 2)).toBe(2);
  });

  it('accepts files that are already bigger, by whole steps', () => {
    expect(fileScale(32, 32, { w: 32, h: 32 }, 2)).toBe(1);
    expect(fileScale(64, 64, { w: 32, h: 32 }, 2)).toBe(0.5);
  });

  it('keeps the proportions when the file is not square like the target', () => {
    expect(fileScale(16, 20, { w: 32, h: 32 }, 2)).toBe(1.6);
  });

  it('uses the plain pixel size for free-size art such as ground tiles', () => {
    expect(fileScale(128, 128, null, 2)).toBe(2);
  });
});

describe('isColorKey', () => {
  it('treats magenta as transparent, with a little tolerance for compression', () => {
    expect(isColorKey(255, 0, 255)).toBe(true);
    expect(isColorKey(250, 12, 245)).toBe(true);
    expect(isColorKey(200, 0, 200)).toBe(false);
    expect(isColorKey(255, 120, 255)).toBe(false);
  });
});

describe('fileFrameCount', () => {
  it('reads square frames from the image itself', () => {
    expect(fileFrameCount(240, 40, 14, true)).toBe(6);
    expect(fileFrameCount(560, 40, 14, true)).toBe(14);
  });

  it('uses the interim frame count when the image is not a row of squares', () => {
    expect(fileFrameCount(31, 9, 1, true)).toBe(1);
  });

  it('never counts squares for sprites whose interim frames are not square (decorations, logo)', () => {
    expect(fileFrameCount(24, 8, 1, false)).toBe(1);
  });
});

describe('framesAvailable', () => {
  it('keeps the frames the file has', () => {
    expect(framesAvailable([2, 3, 4, 5], 6)).toEqual([2, 3, 4, 5]);
  });

  it('drops frames the file lacks', () => {
    expect(framesAvailable([4, 5, 6, 7], 6)).toEqual([4, 5]);
  });

  it('shows frame 0 when the file has none of them', () => {
    expect(framesAvailable([9, 10], 6)).toEqual([0]);
  });
});
