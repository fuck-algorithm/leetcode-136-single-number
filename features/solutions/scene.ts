import {
  ARRAY_LANE,
  RESULT_LANE,
  RULE_BAND,
  accumulatorNode,
  arrayNode,
  cellCenterX,
  lanePitch,
  summaryChip,
  textAnchor
} from './layout';
import { STANDING_RULES } from './model';
import { LEGEND } from './legend';
import type { AlgorithmStep, CanvasArrow, CanvasLabel, CanvasFrame, CanvasNode, LegendItem } from '../../types';

/**
 * 画布上“不依赖具体步骤”的构件：泳道标题、数组方块、扫描看板、箭头、标注。
 * 只做布局与文案，不做状态推进——状态由 frames.ts 的 buildFrames 决定。
 */

export type Chip = {
  value: number;
  count: number;
  order: number;
  /** 读到当前下标为止，这个值已经出现几次 */
  seen: number;
};

/**
 * 看板徽标：揭晓前只报“已读到几个”，揭晓后才露总次数。
 * 否则第一帧就等于告诉观众谁只出现一次。
 */
function chipBadge(chip: Chip, revealed: boolean): string {
  return revealed ? `共${chip.count}` : `读到${chip.seen}`;
}

function chipStatus(chip: Chip, revealed: boolean): CanvasNode['status'] {
  if (chip.count === 1) {
    return revealed ? 'done' : chip.seen > 0 ? 'compare' : 'idle';
  }
  if (chip.seen === 0) {
    return 'idle';
  }
  return chip.seen >= 2 ? 'visited' : 'compare';
}

function chipSublabel(chip: Chip, revealed: boolean): string {
  if (chip.count === 1) {
    if (revealed) {
      return '只出现一次 → 答案';
    }
    // 揭晓前不写“共 1 个”，只反馈“读到了”。
    return chip.seen > 0 ? '已经读到' : '还没读到';
  }
  if (chip.seen === 0) {
    return revealed ? `共 ${chip.count} 个` : '还没读到';
  }
  return chip.seen >= 2 ? '已抵消' : '还差一个';
}

/** 本步算式：画布上字号最大的文字，观众第一眼看的就是它。 */
export function formulaNode(text: string): CanvasNode {
  return {
    id: 'formula',
    label: text,
    x: RULE_BAND.formulaX,
    y: RULE_BAND.formulaY,
    status: 'idle',
    radius: 0,
    shape: 'text',
    anchorX: 'left',
    level: 'display'
  };
}

/** 顶部常驻说明：文字锚点，所有步骤都保留，观众随时能回看。 */
export function ruleNodes(arrayText: string): CanvasNode[] {
  return [
    textAnchor({
      id: 'rule-0',
      text: '目标：找出只出现一次的那个数（其余都出现两次）',
      x: RULE_BAND.x,
      y: RULE_BAND.firstY
    }),
    textAnchor({
      id: 'rule-1',
      text: `① ${STANDING_RULES[0]} — 成对的数字在累计时互相抵消`,
      x: RULE_BAND.x,
      y: RULE_BAND.secondY
    }),
    textAnchor({
      id: 'rule-2',
      text: `② ${STANDING_RULES[1]} — 没被抵消的值原样留到最后`,
      x: RULE_BAND.x,
      y: RULE_BAND.thirdY
    }),
    textAnchor({ id: 'lane-array', text: arrayText, x: ARRAY_LANE.left, y: 246 }),
    textAnchor({
      id: 'lane-bits',
      text: 'ans 的二进制拆位',
      x: RESULT_LANE.x - 118,
      y: RESULT_LANE.bitsY - 44
    })
  ];
}

export interface ArrayStateOptions {
  focus: number | null;
  readUpTo: number;
  pairIndexes?: number[];
  answerIndex?: number;
  total: number;
  radius: number;
}

/** 数组泳道：元素位置永远不变，只有状态与说明变化。 */
export function arrayNodes(numbers: number[], options: ArrayStateOptions): CanvasNode[] {
  const pairIndexes = new Set(options.pairIndexes ?? []);
  return numbers.map((value, index) => {
    let status: CanvasNode['status'] = 'idle';
    let sublabel = `nums[${index}]`;
    if (options.focus === index) {
      // 算法里唯一的“当前值”是 ans，读入的元素用 compare 表示“正在处理”，
      // 保证同一帧只有一个 current。
      status = 'compare';
      sublabel = '正在读入';
    } else if (pairIndexes.has(index)) {
      status = 'compare';
      sublabel = '配对中';
    } else if (options.answerIndex === index) {
      status = 'done';
      sublabel = '没被抵消 · 答案';
    } else if (index < options.readUpTo) {
      status = 'visited';
    }
    return arrayNode({ index, total: options.total, value, status, sublabel, radius: options.radius });
  });
}

export function summaryNodes(chips: Chip[], revealed = false): CanvasNode[] {
  return chips.map((chip) =>
    summaryChip({
      order: chip.order,
      total: chips.length,
      value: chip.value,
      count: chip.count,
      status: chipStatus(chip, revealed),
      badge: chipBadge(chip, revealed),
      sublabel: chipSublabel(chip, revealed)
    })
  );
}

export const summaryTitle = {
  id: 'lane-summary',
  text: '扫描进度看板：每个值读到过几次'
} as const;

/** 读入箭头：从当前方块指向累计器，文字就是这一步的算式。 */
export function readArrow(options: {
  index: number;
  total: number;
  value: number;
  before: number;
  after: number;
}): CanvasArrow {
  const fromX = cellCenterX(options.index, options.total);
  return {
    id: 'flow-read',
    from: { x: fromX, y: ARRAY_LANE.y - lanePitch(options.total) / 2 + 4 },
    to: { x: RESULT_LANE.x - 60, y: RESULT_LANE.y + 20 },
    text: `${options.before} ⊕ ${options.value} = ${options.after}`,
    kind: 'transfer',
    curve: -40,
    labelPosition: 0.6,
    labelOffset: { x: 0, y: -14 }
  };
}

/** 配对弧线：跨过中间的方块，把两个同值位置连起来。 */
export function pairArrow(options: {
  left: number;
  right: number;
  total: number;
}): CanvasArrow {
  const leftX = cellCenterX(options.left, options.total);
  const rightX = cellCenterX(options.right, options.total);
  return {
    id: 'pair-link',
    from: { x: leftX, y: ARRAY_LANE.y - 40 },
    to: { x: rightX, y: ARRAY_LANE.y - 40 },
    text: `nums[${options.left}] 与 nums[${options.right}] 是同一个值`,
    kind: 'return',
    curve: -50,
    labelPosition: 0.5,
    labelOffset: { x: 0, y: -14 }
  };
}

/**
 * 累计器标签固定放在圆点上方：右侧只剩 60px 余量，
 * 放右边会被画布边界裁掉，观众只看到半句话。
 */
export function accumulatorCaption(options: {
  text: string;
  detail: string;
  tone?: 'neutral' | 'accent' | 'warning';
}): CanvasLabel {
  return {
    id: 'lbl-acc',
    targetId: 'acc',
    text: options.text,
    detail: options.detail,
    position: 'top',
    variant: 'caption',
    tone: options.tone ?? 'neutral'
  };
}

export interface StepMeta {
  title: string;
  description: string;
  narration: string;
  operation: AlgorithmStep['operation'];
  anchors: string[];
  variables: Record<string, unknown>;
}

export type RawStep = Pick<
  AlgorithmStep,
  'title' | 'description' | 'narration' | 'operation' | 'binding' | 'frame'
>;

export function pack(
  meta: StepMeta,
  options: {
    nodes: CanvasNode[];
    arrows?: CanvasArrow[];
    labels?: CanvasLabel[];
    notes?: string[];
    metrics: CanvasFrame['metrics'];
    legend?: LegendItem[];
  }
): RawStep {
  return {
    title: meta.title,
    description: meta.description,
    narration: meta.narration,
    operation: meta.operation,
    binding: { anchorIds: meta.anchors, variables: meta.variables },
    frame: {
      nodes: options.nodes,
      edges: [],
      arrows: options.arrows ?? [],
      labels: options.labels ?? [],
      containers: [],
      notes: options.notes ?? [],
      legend: options.legend ?? LEGEND,
      metrics: options.metrics
    }
  };
}

export function accumulator(value: number, status: CanvasNode['status'], sublabel: string): CanvasNode {
  return accumulatorNode({ value, status, sublabel });
}
