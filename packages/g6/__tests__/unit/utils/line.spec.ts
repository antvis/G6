import { getLinesIntersection, isLinesParallel } from '@/src/utils/line';

describe('line', () => {
  it('isLinesParallel', () => {
    expect(
      isLinesParallel(
        [
          [100, 100],
          [100, 50],
        ],
        [
          [100, 150],
          [100, 200],
        ],
      ),
    ).toEqual(true);
    expect(
      isLinesParallel(
        [
          [100, 100],
          [100, 50],
        ],
        [
          [100, 150],
          [150, 200],
        ],
      ),
    ).toEqual(false);
  });

  it('keeps an intersection at the endpoint of the second segment', () => {
    // Reconstructing x from t = 7/25 gives 7.000000000000001.
    const intersection = getLinesIntersection(
      [
        [0, 0],
        [25, 25],
      ],
      [
        [7, 7],
        [6, 8],
      ],
    );
    expect(intersection?.[0]).toBeCloseTo(7);
    expect(intersection?.[1]).toBeCloseTo(7);
  });

  it('getLinesIntersection', () => {
    expect(
      getLinesIntersection(
        [
          [100, 0],
          [100, 200],
        ],
        [
          [0, 100],
          [200, 100],
        ],
      ),
    ).toEqual([100, 100]);
    expect(
      getLinesIntersection(
        [
          [100, 0],
          [100, 200],
        ],
        [
          [0, 100],
          [50, 300],
        ],
      ),
    ).toEqual(undefined);
  });
});
