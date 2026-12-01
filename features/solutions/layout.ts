import type { CanvasNode, MetricItem } from '../../types';

/**
 * LeetCode 136 的统一坐标规则（逻辑画布 1200×720）。
 *
 * 版式四条固定区域，跨步骤位置不变：
 *   中：主数组泳道（整行居中，从左到右，方块下方写 nums[i]）
 *   右：累计异或结果 + 它的二进制拆位（最低位在最右）
 *   下：配对总表（每读到一个新值才出现一张卡，位置由首次出现顺序固定）
 * 观众每一步只需要看一个位置，其余位置保持不动。
 */
export const ARRAY_LANE = {
  left: 84,
  right: 940,
  y: 318,
  maxPitch: 86,
  maxRadius: 34,
  minRadius: 16
} as const;

export const RESULT_LANE = {
  x: 1052,
  y: 318,
  radius: 46,
  bitsY: 496,
  bitsSpan: 272,
  bitPitch: 26,
  bitRadius: 11
} as const;

export const SUMMARY_LANE = {
  left: 84,
  right: 900,
  titleY: 596,
  rowY: 660,
  chipWidth: 112,
  chipGap: 14,
  chipRadius: 21
} as const;

/** 顶部规则带：两行常驻说明，告诉观众这道题靠什么成立。 */
export const RULE_BAND = {
  x: 84,
  firstY: 96,
  secondY: 138,
  thirdY: 180,
  /** 本步算式：大字，独占一行 */
  formulaX: 84,
  formulaY: 62
} as const;

export function lanePitch(total: number): number {
  const span = ARRAY_LANE.right - ARRAY_LANE.left;
  return Math.min(ARRAY_LANE.maxPitch, span / Math.max(total, 1));
}

export function laneStartX(total: number): number {
  const span = ARRAY_LANE.right - ARRAY_LANE.left;
  return ARRAY_LANE.left + (span - lanePitch(total) * total) / 2;
}

export function cellCenterX(index: number, total: number): number {
  return laneStartX(total) + lanePitch(total) * (index + 0.5);
}

/**
 * 方块半径：同一帧内所有元素用同一个值（取整帧最长数字与步距的较小者）。
 * 逐个按自身文字长度取半径会让 1000000 和 7 大小不一，视觉上像“参差不齐”的错误。
 */
export function laneRadius(numbers: number[], total: number): number {
  const longest = Math.max(...numbers.map((value) => String(value).length), 1);
  const fitByPitch = lanePitch(total) / 2 - 6;
  const fitByText = 9 + Math.max(longest - 2, 0) * 4.6;
  return Math.round(
    Math.max(ARRAY_LANE.minRadius, Math.min(ARRAY_LANE.maxRadius, Math.min(fitByText, fitByPitch)))
  );
}

export function arrayNode(options: {
  index: number;
  total: number;
  value: number;
  status: CanvasNode['status'];
  sublabel: string;
  badge?: string;
  /** 整帧统一半径，由 laneRadius 算好后传入 */
  radius: number;
}): CanvasNode {
  const text = String(options.value);
  return {
    id: `a${options.index}`,
    label: text,
    x: cellCenterX(options.index, options.total),
    y: ARRAY_LANE.y,
    status: options.status,
    badge: options.badge ?? String(options.index),
    sublabel: options.sublabel,
    radius: options.radius,
    // 方形 = “数组里的一个位置”，和右侧累计器（圆）在形状上就能区分
    shape: 'square'
  };
}

/** 纯文字锚点：radius 0 只显示文字，用来给泳道起标题。 */
/**
 * 纯文字锚点：radius 0 + shape 'text' 只渲染文字本身，
 * 既用作泳道标题，也用作标注（CanvasLabel）的挂载点。
 * 对齐方式由 anchorX 决定（left/center/right），文字才不会压住数据结构。
 */
export function textAnchor(options: {
  id: string;
  text: string;
  x: number;
  y: number;
  anchorX?: 'left' | 'center' | 'right';
}): CanvasNode {
  return {
    id: options.id,
    label: options.text,
    x: options.x,
    y: options.y,
    status: 'idle',
    radius: 0,
    shape: 'text',
    anchorX: options.anchorX ?? 'left'
  };
}

export function accumulatorNode(options: {
  value: number;
  status: CanvasNode['status'];
  sublabel: string;
}): CanvasNode {
  return {
    id: 'acc',
    label: String(options.value),
    x: RESULT_LANE.x,
    y: RESULT_LANE.y,
    status: options.status,
    badge: 'xor',
    sublabel: options.sublabel,
    radius: RESULT_LANE.radius
  };
}

export function bitNodeId(index: number): string {
  return `b${index}`;
}

/** 二进制位需要的位数：至少 4 位，最多 16 位。 */
export function bitWidthFor(...values: number[]): number {
  const max = Math.max(0, ...values);
  const width = 32 - Math.clz32(max);
  return Math.max(4, Math.min(16, width));
}

/** 一行最多 9 位；超过就折成两行，否则 16/20 位会又小又挤、还越出画布右边。 */
const BITS_PER_ROW = 9;

function rowLayout(count: number): { perRow: number; rows: number; pitch: number } {
  const perRow = Math.min(count, BITS_PER_ROW);
  const rows = Math.ceil(count / perRow);
  const pitch = Math.min(RESULT_LANE.bitPitch, RESULT_LANE.bitsSpan / perRow);
  return { perRow, rows, pitch };
}

/** 第 index 位（0 = 最低位）落在哪一行哪一列：低位在第一行右侧起数。 */
function bitPosition(index: number, count: number): { x: number; y: number; radius: number } {
  const { perRow, pitch } = rowLayout(count);
  const row = Math.floor(index / perRow);
  const columnInRow = index % perRow;
  const rowCount = Math.min(perRow, count - row * perRow);
  const radius = Math.max(7, Math.min(RESULT_LANE.bitRadius, pitch / 2 - 2));
  return {
    x: RESULT_LANE.x + (rowCount / 2 - columnInRow - 0.5) * pitch,
    y: RESULT_LANE.bitsY + row * (RESULT_LANE.bitRadius * 2 + 12),
    radius
  };
}

/** 低位在右、高位在左；跨步骤位置固定，位宽只由输入与累计值决定。 */
export function bitNodes(options: {
  value: number;
  count: number;
  changed?: number[];
  status?: CanvasNode['status'];
}): CanvasNode[] {
  const unsigned = options.value >>> 0;
  const changed = new Set(options.changed ?? []);
  return Array.from({ length: options.count }, (_, index) => {
    const bit = ((unsigned >>> index) & 1) === 1 ? '1' : '0';
    const position = bitPosition(index, options.count);
    return {
      id: bitNodeId(index),
      label: bit,
      x: position.x,
      y: position.y,
      status: options.status ?? (changed.has(index) ? 'compare' : 'idle'),
      sublabel: index === 0 ? '最低位' : index === options.count - 1 ? '最高位' : undefined,
      radius: position.radius
    };
  });
}

/** 这一步异或翻转了哪些位（用于高亮）。 */
export function changedBits(before: number, after: number, count: number): number[] {
  const diff = (before ^ after) >>> 0;
  const out: number[] = [];
  for (let index = 0; index < count; index += 1) {
    if (((diff >>> index) & 1) === 1) {
      out.push(index);
    }
  }
  return out;
}

export function summaryChipId(value: number): string {
  return `sum-${value}`;
}

/** 总表按“首次出现的顺序”落位，新卡只在右侧追加，已有卡不移动。 */
export function summaryChipX(order: number, total: number): number {
  const usable = SUMMARY_LANE.right - SUMMARY_LANE.left;
  const wanted = SUMMARY_LANE.chipWidth + SUMMARY_LANE.chipGap;
  const needed = wanted * Math.max(total - 1, 0) + SUMMARY_LANE.chipWidth;
  const pitch = total > 1 ? Math.min(wanted, (usable - SUMMARY_LANE.chipWidth) / (total - 1)) : 0;
  const startX = SUMMARY_LANE.left + Math.max(0, (usable - needed) / 2);
  return startX + pitch * order;
}

export function summaryChip(options: {
  order: number;
  total: number;
  value: number;
  count: number;
  status: CanvasNode['status'];
  sublabel: string;
  badge?: string;
}): CanvasNode {
  return {
    id: summaryChipId(options.value),
    label: String(options.value),
    x: summaryChipX(options.order, options.total),
    y: SUMMARY_LANE.rowY,
    status: options.status,
    // 徽标只显示“已经读到几个”，总出现次数在收尾时才揭晓，避免剧透答案。
    badge: options.badge ?? `×${options.count}`,
    sublabel: options.sublabel,
    radius: SUMMARY_LANE.chipRadius
  };
}

export function xorMetrics(options: {
  read: number;
  total: number;
  paired: number;
  accumulator: number;
}): MetricItem[] {
  return [
    { label: '已读', value: `${options.read}/${options.total}` },
    { label: '已抵消配对', value: options.paired },
    { label: '累计异或', value: options.accumulator }
  ];
}
