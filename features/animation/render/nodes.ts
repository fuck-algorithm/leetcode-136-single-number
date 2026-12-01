import * as d3 from 'd3';
import type { CanvasNode } from '../../../types';
import { normalizeNodeStatus } from '../motion';
import { fadeOutAndRemove, nodeRadius, type LayerSelection, type RenderTiming } from './common';

function nodeShape(node: CanvasNode): 'circle' | 'square' | 'text' {
  if (node.shape === 'text' || nodeRadius(node) === 0) {
    return 'text';
  }
  return node.shape ?? 'circle';
}

/**
 * 按稳定 id 复用节点，位置只动 transform；
 * 入场缩放淡入、退场缩放淡出，避免整屏重建。
 *
 * 形状是状态之外的第二信号（色觉障碍也能区分角色）：
 *   - 圆（默认）：栈/队列/树/图节点
 *   - 方：数组元素，一行方块读起来就是“下标数组”
 *   - text：纯文字锚点（泳道标题），不画底形
 */
export function renderNodes(layer: LayerSelection, nodesData: CanvasNode[], timing: RenderTiming): void {
  const join = layer
    .selectAll<SVGGElement, CanvasNode>('g.canvas-node')
    .data(nodesData, (node) => node.id);

  const enter = join
    .enter()
    .append('g')
    .attr('class', 'canvas-node')
    // 入场节点必须立刻定位到目标坐标：若先落在 (0,0) 再过渡，
    // 快速跳步时就会出现“一圈元素贴在左上角”的中间态。
    .attr('transform', (node) => `translate(${node.x},${node.y})`)
    .attr('opacity', 0)
    .call((group) => group.append('circle').attr('class', 'node-ring').attr('r', 0))
    .call((group) => group.append('rect').attr('class', 'node-square').attr('rx', 10))
    .call((group) => group.append('circle').attr('class', 'node-core').attr('r', 0))
    .call((group) =>
      group.append('text').attr('class', 'node-label').attr('text-anchor', 'middle').attr('dy', '0.35em')
    )
    .call((group) => group.append('text').attr('class', 'node-badge').attr('text-anchor', 'middle'))
    .call((group) =>
      group.append('text').attr('class', 'node-sublabel').attr('text-anchor', 'middle')
    )
    .call((group) =>
      group.append('text').attr('class', 'node-sub2').attr('text-anchor', 'middle')
    );

  const nodes = enter.merge(join);
  const position = (node: CanvasNode) => `translate(${node.x},${node.y})`;

  nodes
    .attr('class', (node) => {
      const status = normalizeNodeStatus(node);
      const shape = nodeShape(node);
      return `canvas-node node--${status} shape-${shape}${node.kind === 'null' ? ' is-null' : ''}`;
    })
    .attr('data-node-id', (node) => node.id)
    .attr('data-status', (node) => normalizeNodeStatus(node))
    .attr('data-shape', nodeShape);

  const applyCore = (selection: typeof nodes) => {
    selection
      .select<SVGCircleElement>('circle.node-core')
      .attr('r', (node) => (nodeShape(node) === 'circle' ? nodeRadius(node) : 0));
    selection
      .select<SVGRectElement>('rect.node-square')
      .attr('x', (node) => -nodeRadius(node))
      .attr('y', (node) => -nodeRadius(node))
      .attr('width', (node) => (nodeShape(node) === 'square' ? nodeRadius(node) * 2 : 0))
      .attr('height', (node) => (nodeShape(node) === 'square' ? nodeRadius(node) * 2 : 0))
      .attr('rx', (node) => Math.max(6, nodeRadius(node) * 0.28));
    selection
      .select<SVGCircleElement>('circle.node-ring')
      .attr('r', (node) => (nodeShape(node) === 'text' ? 0 : nodeRadius(node) + 7));
  };

  if (timing.reduced) {
    fadeOutAndRemove(join.exit<CanvasNode>(), timing);
    nodes.attr('transform', position).attr('opacity', 1);
    applyCore(nodes);
  } else {
    fadeOutAndRemove(join.exit<CanvasNode>(), timing);

    // 同一 id 重新出现时取消退场，避免被上一轮 exit 过渡删掉。
    nodes.interrupt('exit');

    nodes
      .interrupt('move')
      .transition('move')
      .duration(timing.updateMs)
      .ease(d3.easeCubicOut)
      .attr('transform', position);

    join.attr('opacity', 1);
    enter
      .interrupt('enter')
      .transition('enter')
      .duration(timing.enterMs)
      .ease(d3.easeBackOut)
      .attr('opacity', 1);

    applyCore(nodes);
  }

  // 纯文字锚点（泳道标题、规则卡挂点）：左对齐/右对齐由 anchorX 决定，
  // 避免长标题以中心对齐后把两侧内容压住。
  nodes
    .select<SVGTextElement>('text.node-label')
    .text((node) => node.label)
    // 长数字（如 1000000）按占位宽度自动缩字，避免文字冲出方块边界
    .attr('font-size', (node) => {
      if (nodeShape(node) === 'text') {
        return null;
      }
      // 方块内可用宽度 ≈ 2r - 8；单字符按 0.62em 估算，超出就按比例缩到 9–12px。
      const usable = nodeRadius(node) * 2 - 8;
      const needed = node.label.length * 7.4;
      if (needed <= usable) {
        return null;
      }
      return Math.max(9, Math.round((usable / node.label.length) * 1.5));
    })
    .attr('text-anchor', (node) => {
      if (nodeShape(node) !== 'text') {
        return 'middle';
      }
      return node.anchorX === 'left' ? 'start' : node.anchorX === 'right' ? 'end' : 'middle';
    })
    .attr('x', (node) => (nodeShape(node) === 'text' && node.anchorX === 'left' ? 0 : 0))
    .attr('class', (node) => {
      if (nodeShape(node) !== 'text') {
        return 'node-label';
      }
      return node.level === 'display' ? 'node-label node-label--display' : 'node-label node-label--anchor';
    });

  nodes
    .select<SVGTextElement>('text.node-badge')
    .text((node) => (nodeShape(node) === 'text' ? '' : node.badge ?? ''))
    .attr('y', (node) => -nodeRadius(node) - 10)
    .attr('opacity', (node) => (node.badge && nodeShape(node) !== 'text' ? 1 : 0));

  nodes
    .select<SVGTextElement>('text.node-sublabel')
    .text((node) => (nodeShape(node) === 'text' ? '' : node.sublabel ?? ''))
    .attr('y', (node) => nodeRadius(node) + 15)
    .attr('opacity', (node) => (node.sublabel && nodeShape(node) !== 'text' ? 1 : 0));

  // 第二行备注：解释“这一步这个值发生了什么”，
  // 单行 sublabel 放不下的教学内容放在这里，避免把 node-label 挤得读不清。
  nodes
    .select<SVGTextElement>('text.node-sub2')
    .text((node) => node.subnote ?? '')
    .attr('y', (node) => nodeRadius(node) + 27)
    .attr('opacity', (node) => (node.subnote ? 1 : 0));
}
