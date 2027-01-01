import { COMBO_KEY } from '../constants';
import type { DrawContext } from '../runtime/element';
import type { ComboData } from '../spec';
import type { ID } from '../types';
import { isCollapsed } from '../utils/collapsibility';
import { getSubgraphEdges, getSubgraphRelatedEdges } from '../utils/edge';
import { idOf } from '../utils/id';
import { BaseTransform } from './base-transform';
import type { DrawData } from './types';
import { reassignTo } from './utils';

/**
 * <zh/> 处理组合的收起和展开
 *
 * <en/> Process the collapse and expand of combos
 */
export class CollapseExpandCombo extends BaseTransform {
  public beforeDraw(input: DrawData, context: DrawContext): DrawData {
    if (context.stage === 'visibility') return input;
    if (!this.context.model.model.hasTreeStructure(COMBO_KEY)) return input;

    const { model } = this.context;
    const { add, update, remove } = input;
    if (!add.combos.size && !update.combos.size) return input;

    // combo 添加和更新的顺序为先子后父，因此采用倒序遍历
    // The order of adding and updating combos is first child and then parent, so reverse traversal is used
    const combos = [...update.combos, ...add.combos];
    const visited = new Set<ID>();
    while (combos.length) {
      const [id, combo] = combos.pop()!;
      // 子组合也可能在初始任务列表中 / A combo queued by its parent may also be in the initial draw tasks.
      if (visited.has(id) || remove.combos.has(id)) continue;
      visited.add(id);

      if (isCollapsed(combo)) {
        const descendants = model.getDescendantsData(id);
        const descendantIds = descendants.map(idOf);
        const { internal, external } = getSubgraphRelatedEdges(descendantIds, (id) => model.getRelatedEdgesData(id));

        // 移除所有后代元素 / Remove all descendant elements
        descendants.forEach((descendant) => {
          reassignTo(input, 'remove', model.getElementType(idOf(descendant)), descendant);
        });

        // 如果是内部边/节点 销毁
        // If it is an internal edge/node, destroy it
        internal.forEach((edge) => reassignTo(input, 'remove', 'edge', edge));

        // 如果是外部边，连接到收起对象上
        // If it is an external edge, connect to the collapsed object
        external.forEach((edge) => {
          const id = idOf(edge);
          const edgeElement = this.context.element?.getElement(id);
          if (edgeElement) update.edges.set(id, edge);
          else add.edges.set(id, edge);
        });
      } else {
        const children = model.getChildrenData(id);
        const edges = getSubgraphEdges(children.map(idOf), (id) => model.getRelatedEdgesData(id));

        children.forEach((child) => {
          const id = idOf(child);
          const type = model.getElementType(id);
          reassignTo(input, this.context.element?.getElement(id) ? 'update' : 'add', type, child);
          if (type === 'combo') combos.push([id, child as ComboData]);
        });
        edges.forEach((edge) => {
          reassignTo(input, this.context.element?.getElement(idOf(edge)) ? 'update' : 'add', 'edge', edge);
        });
      }
    }

    return input;
  }
}
