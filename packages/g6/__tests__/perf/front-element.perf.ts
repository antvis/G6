import { Graph } from '@antv/g6';
import type { Test } from 'iperf';

/**
 * Bring `front` of `count` nodes to the front in one `frontElement` call, as drag-element does
 * with the selected nodes when a drag starts. The graph is a chain (each node linked to the next).
 * @param count - number of nodes in the graph
 * @param front - number of nodes brought to the front
 * @returns the test case
 */
const FrontElementTestWrapper = (count: number, front: number): Test => {
  return async ({ container, perf }) => {
    const nodes = Array(count)
      .fill(0)
      .map((_, i) => ({ id: `${i}` }));
    const edges = Array(count - 1)
      .fill(0)
      .map((_, i) => ({ id: `edge-${i}`, source: `${i}`, target: `${i + 1}` }));

    const graph = new Graph({
      container,
      animation: false,
      data: { nodes, edges },
      layout: { type: 'grid' },
    });

    await graph.render();

    const step = count / front;
    const ids = Array.from({ length: front }, (_, i) => nodes[Math.floor(i * step)].id);

    await perf.evaluate(`front ${front} of ${count} nodes`, async () => {
      await graph.frontElement(ids);
    });
  };
};

export const frontElement1Of2000: Test = FrontElementTestWrapper(2000, 1);

export const frontElement200Of2000: Test = FrontElementTestWrapper(2000, 200);

export const frontElement1000Of2000: Test = FrontElementTestWrapper(2000, 1000);

export const frontElement1Of4000: Test = FrontElementTestWrapper(4000, 1);

export const frontElement2000Of4000: Test = FrontElementTestWrapper(4000, 2000);
