import type { EdgeData, GraphData, NodeData } from '../spec';
import type { TreeData } from '../types';
import { dfs } from './traverse';

type TreeDataGetter = {
  getNodeData?: (datum: TreeData, depth: number) => NodeData;
  getEdgeData?: (source: TreeData, target: TreeData) => EdgeData;
  getChildren?: (datum: TreeData) => TreeData[];
};

/**
 * <zh/> 将树数据转换为图数据
 *
 * <en/> Convert tree data to graph data
 * @param treeData - <zh/> 树数据 | <en/> Tree data
 * @param getter - <zh/> 获取节点和边的方法 | <en/> Methods to get nodes and edges
 * @returns <zh/> 图数据 | <en/> Graph data
 */
export function treeToGraphData(treeData: TreeData, getter?: TreeDataGetter): GraphData {
  const {
    getNodeData,
    getEdgeData = (source: TreeData, target: TreeData) => ({ source: source.id, target: target.id }),
    getChildren = (datum: TreeData) => datum.children || [],
  } = getter || {};

  const nodes: NodeData[] = [];
  const edges: EdgeData[] = [];
  // Top-down DFS calls the navigator right after the visitor. Reuse the same children for all three outputs.
  let children: TreeData[];

  dfs(
    treeData,
    (node, depth) => {
      const customNode = getNodeData?.(node, depth);
      if (!customNode) node.depth = depth;
      children = getChildren(node);

      if (customNode) nodes.push(customNode);
      else if (node.children || children.length) nodes.push({ ...node, children: children.map((child) => child.id) });
      else nodes.push(node as NodeData);

      for (const child of children) {
        edges.push(getEdgeData(node, child));
      }
    },
    () => children,
    'TB',
  );

  return { nodes, edges };
}
