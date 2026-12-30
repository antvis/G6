import { Legend } from '@/src/plugins/legend';
import { pluginLegend } from '@@/demos';
import { createDemoGraph, createGraph } from '@@/utils';

const mockEvent: any = {
  __data__: {
    id: 'node__0',
    index: 0,
    style: {
      layout: 'flex',
      labelText: 'a',
      markerLineWidth: 3,
      marker: 'diamond',
      markerStroke: '#000000',
      markerFill: 'red',
      spacing: 4,
      markerSize: 16,
      labelFontSize: 16,
      markerOpacity: 1,
      labelOpacity: 1,
    },
  },
};

describe('plugin legend', () => {
  it('normal', async () => {
    const graph = await createDemoGraph(pluginLegend);
    await expect(graph).toMatchSnapshot(__filename, 'normal');
    graph.destroy();
  });

  it('click', async () => {
    const graph = await createDemoGraph(pluginLegend);

    const legend = graph.getPluginInstance<Legend>('legend');

    legend.click(mockEvent);
    await expect(graph).toMatchSnapshot(__filename, 'click');
    legend.click(mockEvent);
    await expect(graph).toMatchSnapshot(__filename, 'click-again');
    graph.destroy();
  });

  it('update trigger to hover', async () => {
    const graph = await createDemoGraph(pluginLegend);
    graph.setPlugins((plugins) =>
      plugins.map((plugin) => {
        if (typeof plugin === 'object') {
          return {
            ...plugin,
            trigger: 'hover',
            position: 'top',
          };
        }
        return plugin;
      }),
    );

    const legend = graph.getPluginInstance<Legend>('legend');

    legend.mouseenter(mockEvent);
    await expect(graph).toMatchSnapshot(__filename, 'mouseenter');
    legend.mouseleave(mockEvent);
    await expect(graph).toMatchSnapshot(__filename, 'mouseleave');
    graph.destroy();
  });

  it('non-string values', async () => {
    const values = [0, 1, 0, true, 'a', ' ', null, undefined];
    const graph = createGraph({
      animation: false,
      data: { nodes: values.map((cluster, index) => ({ id: `node-${index}`, data: { cluster } })) },
      plugins: [{ key: 'legend', type: 'legend', nodeField: 'cluster', trigger: 'click' }],
    });
    await graph.render();

    const legend = graph.getPluginInstance<Legend>('legend');
    const items = legend['category']!.attributes.data as { id: string; label: string }[];
    expect(items.map(({ label }) => label).sort()).toEqual(['0', '1', 'a', 'true']);

    const { id, label } = items.find(({ label }) => label === '0')!;
    legend.click({ __data__: { id, style: { labelText: label } } } as any);
    expect(graph.getElementDataByState('node', 'selected').map((node) => node.id)).toEqual(['node-0', 'node-2']);

    graph.destroy();
  });
});
