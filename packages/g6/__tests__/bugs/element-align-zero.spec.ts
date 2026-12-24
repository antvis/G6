import { ElementController } from '../../src/runtime/element';

describe('element layout alignment', () => {
  it('translates explicit zeroes without inventing absent axes', async () => {
    const controller = Object.create(ElementController.prototype);
    const nodes = [
      { id: 'anchor', style: { x: 0, y: 0, z: 0 } },
      { id: 'peer', style: { x: 0, y: 7 } },
    ];
    const updateData = jest.fn();
    controller.context = {
      options: { layout: { type: 'dagre' } },
      layout: { simulate: async () => ({ nodes }) },
      model: { getNodeLikeDatum: () => ({ id: 'anchor', style: { x: 100, y: 200, z: 42 } }), updateData },
    };

    await controller.syncLayoutResult('anchor', true);

    expect(updateData).toHaveBeenCalledWith({
      nodes: [
        { id: 'anchor', style: { x: 100, y: 200, z: 42 } },
        { id: 'peer', style: { x: 100, y: 207 } },
      ],
    });
  });
});
