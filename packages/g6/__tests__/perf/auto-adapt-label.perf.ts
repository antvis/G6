import { Graph, type NodeData } from '@antv/g6';
import type { Test } from 'iperf';

/**
 * `count` labelled nodes with the `auto-adapt-label` behaviour and a custom `sortNode` (the heavier
 * node first). `render` includes the behaviour's first pass over every label; each zoom makes it
 * sort the labelled nodes in view again and re-run its collision pass.
 * @param count - number of nodes in the graph
 * @returns the test case
 */
const AutoAdaptLabelTestWrapper = (count: number): Test => {
  return async ({ container, perf }) => {
    const nodes = Array(count)
      .fill(0)
      .map((_, i) => ({ id: `${i}`, data: { weight: (i * 7919) % count } }));

    const graph = new Graph({
      container,
      animation: false,
      data: { nodes },
      layout: { type: 'grid' },
      node: { style: { size: 8, labelText: (d) => d.id } },
      behaviors: [
        {
          key: 'auto-adapt-label',
          type: 'auto-adapt-label',
          sortNode: (a: NodeData, b: NodeData) =>
            Math.sign((b.data!.weight as number) - (a.data!.weight as number)) as -1 | 0 | 1,
        },
      ],
    });

    await perf.evaluate(`render ${count} labelled nodes`, async () => {
      await graph.render();
    });

    await perf.evaluate(`zoom with ${count} labelled nodes`, async () => {
      await graph.zoomTo(0.9, false);
    });

    graph.destroy();
  };
};

export const autoAdaptLabelSortNode1000: Test = AutoAdaptLabelTestWrapper(1000);

export const autoAdaptLabelSortNode2000: Test = AutoAdaptLabelTestWrapper(2000);
