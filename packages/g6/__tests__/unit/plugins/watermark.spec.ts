import type { WatermarkOptions } from '@/src';
import { getTextWatermark } from '@/src/plugins/watermark/util';
import { pluginWatermark, pluginWatermarkImage } from '@@/demos';
import { createDemoGraph } from '@@/utils';

describe('plugin watermark', () => {
  it('watermark text', async () => {
    const graph = await createDemoGraph(pluginWatermark);
    const container = graph.getCanvas().getContainer()!;

    const el = container.querySelector('.g6-watermark') as HTMLDivElement;

    expect(graph.getPlugins()).toEqual([{ type: 'watermark', text: 'hello, \na watermark.', textFontSize: 12 }]);
    expect(el.style.backgroundImage).toContain('data:image/png;base64');

    await graph.destroy();
    expect(container.querySelector('.g6-watermark')).toBeFalsy();
  });

  it('watermark text font', async () => {
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext');
    const getFont = async (style: Partial<WatermarkOptions>) => {
      await getTextWatermark(200, 100, 'text', { textFontSize: 20, ...style });
      return (getContext.mock.results.at(-1)!.value as CanvasRenderingContext2D).font;
    };

    expect(await getFont({ textFontFamily: 'Arial', textFontWeight: 'bold' })).toBe('bold 20px Arial');
    expect(await getFont({ textFontFamily: 'Arial', textFontVariant: 'small-caps', textFontWeight: '700' })).toBe(
      'small-caps 700 20px Arial',
    );
    expect(await getFont({})).toBe('20px serif');
  });

  it('watermark image', async () => {
    const graph = await createDemoGraph(pluginWatermarkImage);
    const container = graph.getCanvas().getContainer()!;

    expect(graph.getPlugins()).toEqual([
      {
        type: 'watermark',
        width: 100,
        height: 100,
        imageURL: 'https://mdn.alipayobjects.com/huamei_qa8qxu/afts/img/A*7svFR6wkPMoAAAAAAAAAAAAADmJ7AQ/original',
      },
    ]);
    await graph.destroy();
    expect(container.querySelector('.g6-watermark')).toBeFalsy();
  });
});
