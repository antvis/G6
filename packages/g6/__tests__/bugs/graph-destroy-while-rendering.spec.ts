import type { GraphOptions } from '@/src';
import { BaseLayout, ExtensionCategory, GraphEvent, register } from '@/src';
import { createGraph } from '@@/utils';

class BrokenLayout extends BaseLayout {
  id = 'broken-layout';

  async execute(): Promise<never> {
    throw new Error('broken layout');
  }
}

describe('bug: destroy graph while rendering', () => {
  const data = {
    nodes: [{ id: 'node-1' }, { id: 'node-2' }],
    edges: [{ source: 'node-1', target: 'node-2' }],
  };

  const cases: [string, GraphOptions][] = [
    ['no layout', { autoFit: 'view' }],
    ['pre layout', { autoFit: 'view', layout: { type: 'grid' } }],
    ['post layout', { autoFit: 'view', layout: { type: 'd3-force' } }],
    ['pipeline layout', { autoFit: 'center', layout: [{ type: 'grid' }, { type: 'circular' }] }],
    ['animation', { animation: true, autoFit: { type: 'view', animation: { duration: 100 } } }],
    ['layout animation', { animation: true, layout: { type: 'grid', preLayout: false, animation: true } }],
  ];

  // 在任务的不同阶段销毁图实例 / Destroy the graph instance at different stages of the task
  const destroyAfterTicks = async (options: GraphOptions, method: 'render' | 'draw' | 'layout', ticks: number) => {
    const graph = createGraph({ data, ...options });
    if (method === 'layout') await graph.render();

    const task = graph[method]();
    // 避免在断言之前出现未处理的 rejection / Avoid unhandled rejection before the assertion
    task.catch(() => {});
    for (let i = 0; i < ticks; i++) await Promise.resolve();

    expect(() => graph.destroy()).not.toThrow();
    await expect(task).resolves.toBeUndefined();
  };

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(cases)('render: %s', async (_, options) => {
    for (let ticks = 0; ticks < 25; ticks++) await destroyAfterTicks(options, 'render', ticks);
  });

  it.each(cases)('draw: %s', async (_, options) => {
    for (let ticks = 0; ticks < 10; ticks++) await destroyAfterTicks(options, 'draw', ticks);
  });

  it.each(cases.filter(([, options]) => options.layout && !options.animation))('layout: %s', async (_, options) => {
    for (let ticks = 0; ticks < 10; ticks++) await destroyAfterTicks(options, 'layout', ticks);
  });

  it('does not finish rendering after destroy', async () => {
    const graph = createGraph({ data, layout: { type: 'grid' } });
    const afterRender = jest.fn();

    const task = graph.render();
    graph.destroy();
    graph.on(GraphEvent.AFTER_RENDER, afterRender);
    await task;

    expect(graph.rendered).toBe(false);
    expect(afterRender).not.toHaveBeenCalled();
  });

  it('still rejects with the error of a graph that is not destroyed', async () => {
    register(ExtensionCategory.LAYOUT, 'broken-layout', BrokenLayout);
    const graph = createGraph({ data, layout: { type: 'broken-layout' } });

    await expect(graph.render()).rejects.toThrow('broken layout');
    await expect(graph.layout()).rejects.toThrow('broken layout');

    graph.destroy();
  });
});
