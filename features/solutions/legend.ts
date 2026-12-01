import type { LegendItem } from '../../types';

/**
 * 本题固定的教学图例：所有步骤共用同一组、顺序不变，
 * 观众不需要在每一步重新学习颜色含义。
 */
export const LEGEND: LegendItem[] = [
  { status: 'idle', label: '还没读' },
  { status: 'current', label: '当前 ans' },
  { status: 'compare', label: '正在读 / 配对' },
  { status: 'visited', label: '已读完' },
  { status: 'done', label: '结论' }
];
