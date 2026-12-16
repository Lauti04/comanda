import { describe, expect, it } from 'vitest';
import { fitWithin } from './resize-image';

describe('fitWithin', () => {
  it('achica manteniendo la proporción y no agranda', () => {
    expect(fitWithin(4000, 3000, 1200)).toEqual({ width: 1200, height: 900 });
    expect(fitWithin(3000, 4000, 1200)).toEqual({ width: 900, height: 1200 });
    expect(fitWithin(300, 200, 1200)).toEqual({ width: 300, height: 200 });
    expect(fitWithin(5000, 1, 1200)).toEqual({ width: 1200, height: 1 });
  });
});
