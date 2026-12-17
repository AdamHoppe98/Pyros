import { describe, expect, it } from 'vitest';
import { addPatch, expirePatches, inTrail, type TrailPatch } from './fireTrail';

describe('Fire Trail (SPEC.md §6.2)', () => {
  const patches: TrailPatch[] = addPatch(addPatch([], 0, 0, 10, 2), 100, 0, 10.1, 2);

  it('burns around each patch', () => {
    expect(inTrail(patches, 10, 5, 22)).toBe(true);
    expect(inTrail(patches, 110, 0, 22)).toBe(true);
    expect(inTrail(patches, 50, 0, 22)).toBe(false);
  });

  it('counts the enemy body: a big enemy at the edge still burns', () => {
    expect(inTrail(patches, 50, 0, 22, 30)).toBe(true);
  });

  it('patches go out after their lifetime', () => {
    expect(expirePatches(patches, 11.9)).toHaveLength(2);
    expect(expirePatches(patches, 12.05)).toHaveLength(1);
    expect(expirePatches(patches, 12.2)).toHaveLength(0);
  });
});
