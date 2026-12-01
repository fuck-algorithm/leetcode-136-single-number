import { describe, expect, it } from 'vitest';
import {
  MAX_LENGTH,
  accumulate,
  countEntries,
  detectValidity,
  generateRandom,
  parseInput,
  shapeInput,
  toBinary
} from '../../../../features/solutions/model';

describe('parseInput', () => {
  it('接受方括号、逗号、空格三种写法', () => {
    for (const raw of ['[4,1,2,1,2]', '4,1,2,1,2', '4 1 2 1 2', '[4，1，2，1，2]']) {
      const result = parseInput(raw);
      expect(result.valid, raw).toBe(true);
      expect(result.parsed).toEqual([4, 1, 2, 1, 2]);
    }
  });

  it('单元素数组合法', () => {
    const result = parseInput('[1]');
    expect(result.valid).toBe(true);
    expect(result.parsed).toEqual([1]);
  });

  it('拒绝空输入与空数组', () => {
    expect(parseInput('').valid).toBe(false);
    expect(parseInput('   ').valid).toBe(false);
    expect(parseInput('[]').valid).toBe(false);
    expect(parseInput('[,]').valid).toBe(false);
  });

  it('拒绝非整数与超范围数值', () => {
    expect(parseInput('[1,2.5]').valid).toBe(false);
    expect(parseInput('[1,abc]').valid).toBe(false);
    expect(parseInput('[-1,1]').valid).toBe(false);
    expect(parseInput('[1,4294967296]').valid).toBe(false);
  });

  it('拒绝中括号不完整', () => {
    expect(parseInput('[1,2,1').valid).toBe(false);
    expect(parseInput('1,2,1]').valid).toBe(false);
  });

  it('拒绝不满足“恰好一个只出现一次”的数据', () => {
    // 全部成对：没有唯一元素
    expect(parseInput('[1,1,2,2]').valid).toBe(false);
    // 两个唯一元素
    expect(parseInput('[1,2,2,3]').valid).toBe(false);
    // 出现三次
    expect(parseInput('[1,1,1,2,2]').valid).toBe(false);
  });

  it('拒绝超过演示上限的数组', () => {
    const tooLong = Array.from({ length: MAX_LENGTH + 1 }, (_, index) => (index === 0 ? 7 : 1));
    // 构造一个长度超限但“合法”的数组：1 出现偶数次没法保证，所以直接用长度判断
    const result = parseInput(`[${tooLong.join(',')}]`);
    expect(result.valid).toBe(false);
  });

  it('错误信息给出可读原因', () => {
    const result = parseInput('[1,1]');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('没有只出现一次');
  });
});

describe('detectValidity', () => {
  it('合法数据返回唯一元素', () => {
    const validity = detectValidity(shapeInput([4, 1, 2, 1, 2]));
    expect(validity.ok).toBe(true);
    expect(validity.single).toBe(4);
    expect(validity.singles).toEqual([4]);
  });

  it('统计每个数值出现次数，保持首次出现顺序', () => {
    expect(countEntries([4, 1, 2, 1, 2])).toEqual([
      { value: 4, count: 1 },
      { value: 1, count: 2 },
      { value: 2, count: 2 }
    ]);
  });

  it('长度超限给出明确错误', () => {
    const numbers = Array.from({ length: MAX_LENGTH + 2 }, (_, index) => index);
    const validity = detectValidity(shapeInput(numbers));
    expect(validity.ok).toBe(false);
    expect(validity.error).toContain(String(MAX_LENGTH));
  });
});

describe('accumulate', () => {
  it('逐元素异或并记录前后值', () => {
    const steps = accumulate([4, 1, 2, 1, 2]);
    expect(steps.map((step) => step.accumulator)).toEqual([4, 5, 7, 6, 4]);
    expect(steps[0].before).toBe(0);
    expect(steps[4].accumulator).toBe(4);
  });

  it('统计前缀里已消去的配对数', () => {
    const steps = accumulate([4, 1, 2, 1, 2]);
    expect(steps.map((step) => step.pairedPrefix)).toEqual([0, 0, 0, 1, 2]);
  });

  it('记录该值在前缀里出现过几次', () => {
    const steps = accumulate([1, 1, 1, 1, 2]);
    expect(steps.map((step) => step.seen)).toEqual([1, 2, 3, 4, 1]);
  });
});

describe('generateRandom', () => {
  it('生成的输入一定能通过校验', () => {
    for (let round = 0; round < 30; round += 1) {
      const raw = generateRandom();
      const result = parseInput(raw);
      expect(result.valid, raw).toBe(true);
    }
  });

  it('随机数据不少于 3 个元素且含成对数字', () => {
    const parsed = parseInput(generateRandom()).parsed as number[];
    expect(parsed.length).toBeGreaterThanOrEqual(3);
    const counts = countEntries(parsed);
    expect(counts.filter((entry) => entry.count === 1)).toHaveLength(1);
    expect(counts.filter((entry) => entry.count === 2).length).toBeGreaterThan(0);
  });
});

describe('toBinary', () => {
  it('按位宽左补零', () => {
    expect(toBinary(0, 4)).toBe('0000');
    expect(toBinary(5, 4)).toBe('0101');
    expect(toBinary(15, 4)).toBe('1111');
  });

  it('负数按无符号 32 位处理，不出现负号', () => {
    expect(toBinary(-1, 4)).toBe('1111');
  });
});
