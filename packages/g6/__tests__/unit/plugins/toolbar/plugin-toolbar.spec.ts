import { pluginToolbarBuildIn } from '@@/demos';
import { createDemoGraph, createGraph } from '@@/utils';
import { get } from '@antv/util';

describe('plugin toolbar', () => {
  it('toolbar', async () => {
    const graph = await createDemoGraph(pluginToolbarBuildIn);
    const container = graph.getCanvas().getContainer()!;

    const el = container.querySelector('.g6-toolbar') as HTMLDivElement;

    expect(graph.getPlugins().length).toBe(1);
    expect(get(graph.getPlugins(), [0, 'position'])).toBe('top-left');

    expect(el.querySelectorAll('.g6-toolbar-item').length).toBe(9);

    graph.destroy();
    expect(container.querySelector('.g6-toolbar-item')).toBeFalsy();
  });

  it('preserves special characters in toolbar attributes and click values', async () => {
    const id = 'icon"&amp;';
    const value = 'edit "A" &amp; B';
    const title = 'Show "<details>" &amp; more';
    const onClick = jest.fn();
    const graph = createGraph({
      plugins: [{ type: 'toolbar', getItems: () => [{ id, value, title }], onClick }],
    });
    await graph.render();

    const item = graph.getCanvas().getContainer()!.querySelector<HTMLElement>('.g6-toolbar-item')!;
    expect(item.title).toBe(title);
    expect(item.querySelector('use')!.getAttribute('xlink:href')).toBe(`#${id}`);
    item.click();
    expect(onClick).toHaveBeenCalledWith(value, item);
    graph.destroy();
  });
});
