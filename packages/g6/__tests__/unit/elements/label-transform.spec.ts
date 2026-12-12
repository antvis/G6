import type { NodeStyle } from '@/src/spec/element/node';
import { createGraph } from '@@/utils';
import type { TransformArray } from '@antv/g';

describe('element label transform', () => {
  const getLabelMinY = async (labelTransform?: TransformArray | null) => {
    const graph = createGraph({
      animation: false,
      node: {
        style: {
          size: 40,
          labelText: 'label',
          labelPlacement: 'bottom',
          ...(labelTransform === undefined ? {} : { labelTransform }),
        } as NodeStyle,
      },
      data: { nodes: [{ id: 'node-0', style: { x: 100, y: 100 } }] },
    });

    await graph.render();

    // @ts-expect-error private method
    const node = graph.context.element.getElement('node-0')!;
    const label = node.getShape('label');
    const [, minY] = label.getBounds().min;
    graph.destroy();
    return minY;
  };

  it('keeps labelPlacement when labelTransform is null', async () => {
    const expected = await getLabelMinY();
    expect(expected).toBeGreaterThan(100);
    expect(await getLabelMinY(null)).toBe(expected);
  });

  it('keeps labelPlacement when labelTransform is an empty array', async () => {
    const expected = await getLabelMinY();
    expect(await getLabelMinY([])).toBe(expected);
  });

  it('still lets a non-empty labelTransform override the placement translate', async () => {
    const expected = await getLabelMinY();
    expect(await getLabelMinY([['translate', 0, 0]])).toBeLessThan(expected);
  });
});
