import { Graph } from '@antv/g6';
import type { Test } from 'iperf';

/**
 * Remove the last `remove` nodes of a chain of `count` nodes (each node linked to the next), so
 * their edges are removed too. `removeNodeData` only changes the data; `draw` renders the change.
 * @param count - number of nodes in the graph
 * @param remove - number of nodes to remove
 * @returns the test case
 */
const RemoveNodeTestWrapper = (count: number, remove: number): Test => {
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

    const ids = nodes.slice(count - remove).map((node) => node.id);

    await perf.evaluate(`remove ${remove} of ${count} nodes`, async () => {
      graph.removeNodeData(ids);
    });

    await perf.evaluate(`draw after removing ${remove} of ${count} nodes`, async () => {
      await graph.draw();
    });
  };
};

export const removeNode1Of2000: Test = RemoveNodeTestWrapper(2000, 1);

export const removeNode1000Of2000: Test = RemoveNodeTestWrapper(2000, 1000);

export const removeNode2000Of2000: Test = RemoveNodeTestWrapper(2000, 2000);

export const removeNode1Of4000: Test = RemoveNodeTestWrapper(4000, 1);

export const removeNode2000Of4000: Test = RemoveNodeTestWrapper(4000, 2000);
