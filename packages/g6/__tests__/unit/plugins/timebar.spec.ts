import type { Timebar } from '@/src';
import { pluginTimebar } from '@@/demos';
import { createDemoGraph, createGraph, sleep } from '@@/utils';

describe('plugin timebar', () => {
  it('time type, modify', async () => {
    const graph = await createDemoGraph(pluginTimebar);

    await expect(graph).toMatchSnapshot(__filename);
    const timebar = graph.getPluginInstance<Timebar>('timebar');

    timebar.play();
    await sleep(1000);
    await expect(graph).toMatchSnapshot(__filename, 'play-1-time-modify');

    await sleep(1000);
    await expect(graph).toMatchSnapshot(__filename, 'play-2-time-modify');

    timebar.pause();

    timebar.backward();
    await expect(graph).toMatchSnapshot(__filename, 'backward-1-time-modify');

    timebar.forward();
    await expect(graph).toMatchSnapshot(__filename, 'forward-1-time-modify');

    timebar.forward();
    await expect(graph).toMatchSnapshot(__filename, 'forward-2-time-modify');

    timebar.reset();
    await expect(graph).toMatchSnapshot(__filename, 'reset-modify');

    graph.destroy();
  });

  it('time type, visibility', async () => {
    const graph = await createDemoGraph(pluginTimebar);
    const timebar = graph.getPluginInstance<Timebar>('timebar');

    timebar.update({
      mode: 'visibility',
    });

    timebar.forward();
    await expect(graph).toMatchSnapshot(__filename, 'forward-1-time-visibility');

    timebar.forward();
    timebar.forward();
    timebar.backward();
    await expect(graph).toMatchSnapshot(__filename, 'backward-1-time-visibility');

    timebar.reset();
    await expect(graph).toMatchSnapshot(__filename, 'reset-visibility');

    graph.destroy();
  });

  it('hides the edges of hidden nodes, visibility', async () => {
    const day = (date: number) => new Date(2023, 7, date).getTime();
    const graph = createGraph({
      data: {
        nodes: [
          { id: 'a', data: { timestamp: day(1) } },
          { id: 'b', data: { timestamp: day(1) } },
          { id: 'c', data: { timestamp: day(2) } },
        ],
        edges: [
          { id: 'a-b', source: 'a', target: 'b', data: { timestamp: day(2) } },
          { id: 'b-c', source: 'b', target: 'c', data: { timestamp: day(2) } },
        ],
      },
      plugins: [
        { type: 'timebar', key: 'timebar', mode: 'visibility', data: [day(1), day(2)], values: [day(1), day(2)] },
      ],
    });
    await graph.render();
    const timebar = graph.getPluginInstance<Timebar>('timebar');
    const visibleAt = (range: [number, number]) => {
      timebar['hiddenElements'](range);
      return ['a', 'b', 'c', 'a-b', 'b-c'].filter((id) => graph.getElementVisibility(id) !== 'hidden');
    };

    expect(visibleAt([day(1), day(1)])).toEqual(['a', 'b', 'a-b']);
    expect(visibleAt([day(2), day(2)])).toEqual(['c']);
    expect(visibleAt([day(1), day(2)])).toEqual(['a', 'b', 'c', 'a-b', 'b-c']);

    timebar.update({ elementTypes: ['node', 'edge'] });
    expect(visibleAt([day(1), day(1)])).toEqual(['a', 'b']);
    expect(visibleAt([day(2), day(2)])).toEqual(['c']);
    expect(visibleAt([day(1), day(2)])).toEqual(['a', 'b', 'c', 'a-b', 'b-c']);

    graph.destroy();
  });

  it('chart type', async () => {
    // In current, cannot capture the timebar snapshot
  });

  it('event callback', async () => {
    const onChange = jest.fn();
    const onRest = jest.fn();
    const onPlay = jest.fn();
    const onPause = jest.fn();
    const onBackward = jest.fn();
    const onForward = jest.fn();

    const graph = await createDemoGraph(pluginTimebar);
    const timebar = graph.getPluginInstance<Timebar>('timebar');

    timebar.update({
      onChange,
      onRest,
      onPlay,
      onPause,
      onBackward,
      onForward,
    });

    // api calls do not trigger event callbacks
    // timebar.play();
    // expect(onPlay).toHaveBeenCalledTimes(1);
    // timebar.pause();
    // expect(onPause).toHaveBeenCalledTimes(1);
    // timebar.forward();
    // expect(onForward).toHaveBeenCalledTimes(1);
    // timebar.backward();
    // expect(onBackward).toHaveBeenCalledTimes(1);
  });
});
