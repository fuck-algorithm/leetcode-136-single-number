import type { InputValidationResult } from '../../types';

/**
 * LeetCode 136 的纯数据层：解析、校验、异或推演。
 * 这里不放任何 DOM / 动画逻辑；步骤只做快照，UI 只负责重放。
 */

export interface InputShape {
  numbers: number[];
  raw: string;
}

export interface CountEntry {
  value: number;
  count: number;
}

export interface AccumulateStep {
  index: number;
  value: number;
  before: number;
  accumulator: number;
  /** 读到第 index 个元素后，整个前缀里已消去的配对数 */
  pairedPrefix: number;
  /** 该值在该前缀中出现的次数 */
  seen: number;
}

export interface Validity {
  ok: boolean;
  error?: string;
  single?: number;
  singles: number[];
  counts: CountEntry[];
}

export const MAX_LENGTH = 12;

/** 本题只依赖的两条异或规则，所有步骤共用同一措辞，避免观众反复重新理解。 */
export const STANDING_RULES = ['相同数字异或 ⇒ 0', '与 0 异或 ⇒ 保留原值'] as const;
export const MAX_VALUE = 0xffffffff;

export function countEntries(numbers: number[]): CountEntry[] {
  const counts = new Map<number, number>();
  for (const value of numbers) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const entries: CountEntry[] = [];
  for (const value of numbers) {
    if (!entries.some((entry) => entry.value === value)) {
      entries.push({ value, count: counts.get(value) ?? 0 });
    }
  }
  return entries;
}

export function detectValidity(shape: InputShape): Validity {
  const entries = countEntries(shape.numbers);
  const singles = entries.filter((entry) => entry.count === 1).map((entry) => entry.value);
  const odd = entries.filter((entry) => entry.count % 2 === 1 && entry.count > 1);

  if (shape.numbers.length === 0) {
    return { ok: false, error: '数组为空：请至少输入一个数字', singles, counts: entries };
  }
  if (shape.numbers.length > MAX_LENGTH) {
    return {
      ok: false,
      error: `最多演示 ${MAX_LENGTH} 个元素，当前 ${shape.numbers.length} 个`,
      singles,
      counts: entries
    };
  }
  if (singles.length !== 1) {
    return {
      ok: false,
      error:
        singles.length === 0
          ? '没有只出现一次的元素：所有数字都成对了'
          : `有 ${singles.length} 个元素只出现一次（${singles.join('、')}），本题要求恰好一个`,
      singles,
      counts: entries
    };
  }
  if (odd.length > 0) {
    return {
      ok: false,
      error: `这些数字出现了奇数次但不止一次：${odd
        .map((entry) => `${entry.value} 出现 ${entry.count} 次`)
        .join('、')}`,
      singles,
      counts: entries
    };
  }
  return { ok: true, single: singles[0], singles, counts: entries };
}

/** 支持 `[4,1,2,1,2]`、`4,1,2,1,2`、`4 1 2 1 2` 三种写法。 */
export function parseInput(raw: string): InputValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: '请输入数组，例如 [4,1,2,1,2]' };
  }

  let body = trimmed;
  if (body.startsWith('[') || body.endsWith(']')) {
    if (!body.startsWith('[') || !body.endsWith(']')) {
      return { valid: false, error: '中括号不完整，请写成 [4,1,2,1,2]' };
    }
    body = body.slice(1, -1);
  }

  const tokens = body
    .split(/[,，\s]+/)
    .map((token) => token.trim())
    .filter((token) => token !== '');

  if (tokens.length === 0) {
    return { valid: false, error: '数组为空，请至少输入一个整数' };
  }

  const numbers: number[] = [];
  for (const token of tokens) {
    if (!/^\d+$/.test(token)) {
      return { valid: false, error: `「${token}」不是合法的非负整数` };
    }
    const value = Number(token);
    if (!Number.isSafeInteger(value) || value > MAX_VALUE) {
      return { valid: false, error: `「${token}」超出 32 位无符号整数范围` };
    }
    numbers.push(value);
  }

  const validity = detectValidity({ numbers, raw: trimmed });
  if (!validity.ok) {
    return { valid: false, error: validity.error };
  }

  return { valid: true, parsed: numbers };
}

export function shapeInput(numbers: number[]): InputShape {
  return { numbers, raw: numbers.join(',') };
}

/** 取低 width 位的二进制（负数按补码、超宽值只留低位），保证长度恒等于 width。 */
export function toBinary(value: number, width: number): string {
  const masked = width >= 32 ? value >>> 0 : (value >>> 0) & ((1 << width) - 1);
  return masked.toString(2).padStart(width, '0');
}

/** 逐元素异或；返回每一步的 before / after 快照。 */
export function accumulate(numbers: number[]): AccumulateStep[] {
  let accumulator = 0;
  const pairsByValue = new Map<number, number>();
  return numbers.map((value, index) => {
    const before = accumulator;
    accumulator = (accumulator ^ value) >>> 0;
    const seen = numbers.slice(0, index + 1).filter((item) => item === value).length;
    pairsByValue.set(value, Math.floor(seen / 2));
    const pairedPrefix = Array.from(pairsByValue.values()).reduce((sum, item) => sum + item, 0);
    return { index, value, before, accumulator, pairedPrefix, seen };
  });
}

export function generateRandom(): string {
  const pairCount = Math.floor(Math.random() * 4) + 1;
  const used = new Set<number>();
  const next = (): number => {
    let value = Math.floor(Math.random() * 90) + 3;
    while (used.has(value)) {
      value = Math.floor(Math.random() * 90) + 3;
    }
    used.add(value);
    return value;
  };

  const numbers: number[] = [];
  for (let index = 0; index < pairCount; index += 1) {
    const value = next();
    numbers.push(value, value);
  }
  numbers.push(next());
  // 洗牌，避免“成对相邻”提前泄露答案
  for (let index = numbers.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [numbers[index], numbers[swap]] = [numbers[swap], numbers[index]];
  }
  return numbers.join(',');
}
