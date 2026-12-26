import type { ElementType, Graph } from '@/src';
import { GraphEvent, setVisibility } from '@/src';
import { behaviorOptimizeViewportTransform } from '@@/demos';
import { createDemoGraph, createGraph } from '@@/utils';
import type { DisplayObject } from '@antv/g';

it('keeps a previously hidden label hidden after a viewport transform', async () => {
  const graph = createGraph({
    data: { nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] },
    node: { style: { labelText: (datum) => datum.id } },
    behaviors: [{ type: 'optimize-viewport-transform', shapes: { node: ['key'] } }],
  });
  await graph.render();
  await graph.hideElement('c', false);
  // @ts-expect-error access private property
  const getLabel = (id: string) => graph.context.element!.getElement(id)!.getShape('label');
  const first = getLabel('a');
  const second = getLabel('b');
  setVisibility(first, 'hidden');

  jest.useFakeTimers();
  try {
    const transform = () => {
      graph.emit(GraphEvent.BEFORE_TRANSFORM);
      expect(second.style.visibility).toBe('hidden');
      graph.emit(GraphEvent.AFTER_TRANSFORM);
      jest.advanceTimersByTime(200);
    };

    transform();
    expect(second.style.visibility).toBe('visible');
    expect(first.style.visibility).toBe('hidden');
    expect(getLabel('c').style.visibility).toBe('hidden');

    setVisibility(first, 'visible');
    transform();
    expect(first.style.visibility).toBe('visible');
  } finally {
    jest.useRealTimers();
    graph.destroy();
  }
});

describe('behavior optimize canvas', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorOptimizeViewportTransform, { animation: false });
  });

  it('viewport', async () => {
    await expect(graph).toMatchSnapshot(__filename);

    graph.emit(GraphEvent.BEFORE_TRANSFORM, {
      type: GraphEvent.BEFORE_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, -3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'viewport-change-key');
    graph.emit(GraphEvent.AFTER_TRANSFORM, {
      type: GraphEvent.AFTER_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, 3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'after-viewport-change');
  });

  it("show node's key and icon shapes", async () => {
    graph.updateBehavior({
      key: 'optimize-viewport-transform',
      shapes: (type: ElementType, shape: DisplayObject) => type === 'node' && ['key', 'text'].includes(shape.className),
    });
    graph.emit(GraphEvent.BEFORE_TRANSFORM, {
      type: GraphEvent.BEFORE_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, -3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'viewport-change-key-text');
    graph.emit(GraphEvent.AFTER_TRANSFORM, {
      type: GraphEvent.AFTER_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, 3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'after-viewport-change');
  });

  it("show node's key and edge's key", async () => {
    graph.updateBehavior({
      key: 'optimize-viewport-transform',
      shapes: {
        node: ['key'],
        edge: ['key'],
      },
    });
    graph.emit(GraphEvent.BEFORE_TRANSFORM, {
      type: GraphEvent.BEFORE_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, -3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'viewport-change-keys');
    graph.emit(GraphEvent.AFTER_TRANSFORM, {
      type: GraphEvent.AFTER_TRANSFORM,
      data: {
        mode: 'relative',
        translate: [0, 3],
      },
    });
    await expect(graph).toMatchSnapshot(__filename, 'after-viewport-change');
  });

  it('destroy', () => {
    graph.destroy();
  });
});
