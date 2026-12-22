import { describe, it, expect } from 'vitest';
import { sleeveFragments, getLayers } from './mascotLayers';
import type { SleeveSet } from './itemArt.generated';

const s: SleeveSet = {
  right: { rest: 'R-rest', waveHalf: 'R-waveHalf', waveUp: 'R-waveUp', up: 'R-up' },
  left: { rest: 'L-rest', up: 'L-up' },
  rightBack: 'R-back',
  leftBack: 'L-back',
};

describe('sleeveFragments', () => {
  it('right sleeve follows the wave, left stays at rest', () => {
    expect(sleeveFragments(s, 'waveUp', 'front')).toEqual({ right: 'R-waveUp', left: 'L-rest' });
  });
  it('both sleeves go up for a celebration', () => {
    expect(sleeveFragments(s, 'up', 'front')).toEqual({ right: 'R-up', left: 'L-up' });
  });
  it('uses the back sleeves from behind whatever the pose', () => {
    expect(sleeveFragments(s, 'waveHalf', 'back')).toEqual({ right: 'R-back', left: 'L-back' });
  });
  it('is empty without sleeves', () => {
    expect(sleeveFragments(undefined, 'up', 'front')).toEqual({ right: '', left: '' });
  });
});

describe('getLayers sleeves', () => {
  it('has empty sleeve layers when nothing sleeved is worn', () => {
    const l = getLayers('happy', 'front', 'rest', 'stand', {});
    expect(l.leftSleeve).toMatch(/^<svg[^>]*><\/svg>$/);
    expect(l.rightSleeve).toMatch(/^<svg[^>]*><\/svg>$/);
  });
});
