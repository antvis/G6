import { replaceTranslateInTransform } from '@/src/utils/transform';

describe('transform', () => {
  it('replaceTranslateInTransform with string transform and unset z', () => {
    expect(replaceTranslateInTransform(10, 20, undefined, 'rotate(30deg)')).toBe('translate(10, 20)rotate(30deg)');
  });

  it('replaceTranslateInTransform with null transform and unset z', () => {
    expect(replaceTranslateInTransform(10, 20, undefined, null as unknown as string)).toBe('translate(10, 20)');
  });

  it('replaceTranslateInTransform replaces existing translate in string transform', () => {
    expect(replaceTranslateInTransform(10, 20, undefined, 'translate(1, 2)rotate(30deg)')).toBe(
      'translate(10, 20)rotate(30deg)',
    );
    expect(replaceTranslateInTransform(10, 20, undefined, 'translate3d(1, 2, 3)rotate(30deg)')).toBe(
      'translate(10, 20)rotate(30deg)',
    );
  });

  it('replaceTranslateInTransform with string transform and z', () => {
    expect(replaceTranslateInTransform(10, 20, 0, 'rotate(30deg)')).toBe('translate(10, 20)rotate(30deg)');
    expect(replaceTranslateInTransform(10, 20, 5, 'rotate(30deg)')).toBe('translate3d(10, 20, 5)rotate(30deg)');
  });

  it('replaceTranslateInTransform with array transform', () => {
    expect(replaceTranslateInTransform(10, 20, undefined, [['rotate', 30]])).toEqual([
      ['translate', 10, 20],
      ['rotate', 30],
    ]);
    expect(replaceTranslateInTransform(10, 20, 5, [['rotate', 30]])).toEqual([
      ['translate3d', 10, 20, 5],
      ['rotate', 30],
    ]);
    expect(replaceTranslateInTransform(10, 20, undefined, [['translate', 10, 20]])).toBeNull();
    expect(replaceTranslateInTransform(0, 0, 0, '')).toBeNull();
  });
});
