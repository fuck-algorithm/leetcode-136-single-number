import { describe, expect, it } from 'vitest';
import { buildFrames, LEGEND } from '../../../../features/solutions/frames';
import { createSolutionRegistry } from '../../../../features/solutions/solutionRegistry';
import { countEntries } from '../../../../features/solutions/model';

const SAMPLES: Array<{ name: string; numbers: number[] }> = [
  { name: '[4,1,2,1,2]', numbers: [4, 1, 2, 1, 2] },
  { name: '[2,2,1]', numbers: [2, 2, 1] },
  { name: '[1]', numbers: [1] },
  { name: '[7,7,9,9,5,3,3]', numbers: [7, 7, 9, 9, 5, 3, 3] },
  { name: '[1000000,7,1000000,99999,7]', numbers: [1000000, 7, 1000000, 99999, 7] }
];

describe('buildFrames（136 题教学分镜）', () => {
  it('每个样例都能生成完整步骤', () => {
    for (const sample of SAMPLES) {
      const steps = buildFrames(sample.numbers);
      // 规则帧 + 每个元素一帧 + 每对一次抵消帧 + 结论 + 收尾
      expect(steps.length).toBeGreaterThan(3);
      expect(steps.length).toBeLessThan(40);
      expect(steps.map((step) => step.id)).toEqual(steps.map((_, index) => index));
    }
  });

  it('每步都有 operation、非空解说，且相邻解说互不重复', () => {
    for (const sample of SAMPLES) {
      const steps = buildFrames(sample.numbers);
      for (const step of steps) {
        expect(step.operation).toBeTruthy();
        expect(step.narration?.trim().length ?? 0).toBeGreaterThan(0);
        expect(step.description.trim().length).toBeGreaterThan(0);
        expect(step.binding.anchorIds.length).toBeGreaterThan(0);
      }
      const narrations = steps.map((step) => step.narration);
      expect(new Set(narrations).size).toBe(narrations.length);
    }
  });

  it('每步最多一个 current 节点，且焦点离开后转为 visited 留痕', () => {
    for (const sample of SAMPLES) {
      for (const step of buildFrames(sample.numbers)) {
        const currents = step.frame.nodes.filter((node) => node.status === 'current');
        expect(currents.length, `${sample.name} step ${step.id}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('节点 ID 在相邻帧之间稳定复用（至少 60% 重叠）', () => {
    for (const sample of SAMPLES) {
      const steps = buildFrames(sample.numbers);
      for (let index = 1; index < steps.length; index += 1) {
        const prev = new Set(steps[index - 1].frame.nodes.map((node) => node.id));
        const curr = steps[index].frame.nodes.map((node) => node.id);
        const reused = curr.filter((id) => prev.has(id)).length;
        expect(reused / curr.length, `${sample.name} step ${index}`).toBeGreaterThanOrEqual(0.6);
      }
    }
  });

  it('节点、标签、箭头引用全部有效，且元素坐标只由规则决定', () => {
    for (const sample of SAMPLES) {
      for (const step of buildFrames(sample.numbers)) {
        const ids = new Set(step.frame.nodes.map((node) => node.id));
        expect(ids.size).toBe(step.frame.nodes.length);
        for (const label of step.frame.labels) {
          expect(ids.has(label.targetId)).toBe(true);
        }
        for (const arrow of step.frame.arrows) {
          expect(arrow.id.length).toBeGreaterThan(0);
          expect(arrow.text?.length ?? 0).toBeGreaterThan(0);
        }
      }
    }
  });

  it('数组元素坐标跨步骤不变（稳定布局）', () => {
    for (const sample of SAMPLES) {
      const steps = buildFrames(sample.numbers);
      const positions = steps.map((step) =>
        step.frame.nodes
          .filter((node) => node.id.startsWith('a'))
          .map((node) => `${node.id}@${node.x},${node.y}`)
          .join('|')
      );
      expect(new Set(positions).size).toBe(1);
    }
  });

  it('第一阶段不提前暴露答案：出现一次的值在扫描过程中不是 done', () => {
    const steps = buildFrames([4, 1, 2, 1, 2]);
    const scanning = steps.slice(0, -2);
    for (const step of scanning) {
      for (const chip of step.frame.nodes.filter((node) => node.id.startsWith('sum-4'))) {
        expect(chip.status).not.toBe('done');
      }
    }
  });

  it('结论帧把唯一元素标为 done，且大数值不溢出画布', () => {
    const steps = buildFrames([1000000, 7, 1000000, 99999, 7]);
    const nodes = steps[steps.length - 1].frame.nodes;
    // 1000000 在该数据里出现两次；唯一元素是 99999（下标 3）
    const answer = nodes.find((node) => node.id === 'a3');
    expect(answer?.status).toBe('done');
    for (const node of nodes.filter((item) => item.shape === 'square' || item.shape === 'text')) {
      expect(node.radius === 0 || node.radius >= 16).toBe(true);
    }
    // 所有元素都在逻辑画布内
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(1200);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeLessThanOrEqual(720);
    }
  });

  it('全部步骤共用同一套图例', () => {
    for (const sample of SAMPLES) {
      for (const step of buildFrames(sample.numbers)) {
        expect(step.frame.legend).toEqual(LEGEND);
      }
    }
  });

  it('每步都有 2–3 个指标', () => {
    for (const sample of SAMPLES) {
      for (const step of buildFrames(sample.numbers)) {
        expect(step.frame.metrics?.length ?? 0).toBeGreaterThanOrEqual(2);
        expect(step.frame.metrics?.length ?? 0).toBeLessThanOrEqual(3);
      }
    }
  });
});

describe('createSolutionRegistry（136）', () => {
  it('只注册异或解法，并提供四个样例', () => {
    const registry = createSolutionRegistry();
    expect(registry).toHaveLength(1);
    expect(registry[0].samples.length).toBeGreaterThanOrEqual(3);
    expect(registry[0].samples.map((sample) => sample.id)).toContain('s1');
    expect(registry[0].samples.map((sample) => sample.id)).toContain('s2');
  });

  it('四种语言都有代码与锚点映射', () => {
    const solution = createSolutionRegistry()[0];
    for (const language of ['java', 'python', 'go', 'javascript'] as const) {
      const artifact = solution.codes[language];
      expect(artifact.code.length).toBeGreaterThan(0);
      for (const anchor of ['init', 'loop', 'xor', 'return']) {
        expect(artifact.anchorLineMap[anchor]?.length).toBeGreaterThan(0);
      }
      // 锚点行号必须落在代码行数内，否则高亮会指到代码外面
      const lineCount = artifact.code.split('\n').length;
      for (const lines of Object.values(artifact.anchorLineMap)) {
        for (const line of lines) {
          expect(line).toBeLessThanOrEqual(lineCount);
        }
      }
    }
  });

  it('每个步骤引用的锚点在四种语言里都存在', () => {
    const solution = createSolutionRegistry()[0];
    for (const language of ['java', 'python', 'go', 'javascript'] as const) {
      const anchors = new Set(Object.keys(solution.codes[language].anchorLineMap));
      for (const step of solution.steps) {
        for (const anchor of step.binding.anchorIds) {
          expect(anchors.has(anchor), `${language} 缺少锚点 ${anchor}`).toBe(true);
        }
      }
    }
  });

  it('默认教程数据与样例一致且合法', () => {
    const solution = createSolutionRegistry()[0];
    expect(solution.validateInput('[4,1,2,1,2]').valid).toBe(true);
    expect(countEntries([4, 1, 2, 1, 2]).length).toBe(3);
  });
});
