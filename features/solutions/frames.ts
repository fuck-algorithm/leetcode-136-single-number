import { bitNodes, bitWidthFor, changedBits, laneRadius, xorMetrics, SUMMARY_LANE, textAnchor } from './layout';
import {
  MAX_LENGTH,
  accumulate,
  countEntries,
  detectValidity,
  shapeInput,
  toBinary
} from './model';
import { LEGEND } from './legend';
import {
  accumulatorCaption,
  arrayNodes,
  accumulator,
  formulaNode,
  pairArrow,
  pack,
  readArrow,
  ruleNodes,
  summaryNodes,
  summaryTitle,
  type Chip,
  type RawStep
} from './scene';
import type { AlgorithmStep } from '../../types';

/**
 * 教学分镜（每帧都是快照；UI 只重放，不重算）。
 *
 * 认知路径按“第一次看这道题的人”编排：
 *   ① 顶部常驻：题目要什么、两条异或规则（靠公式，不靠记忆）
 *   ② 一个数一个数地读，每读一次都在累计器上做异或，并高亮翻转的二进制位
 *   ③ 读到同值伙伴时把两个方块用弧线连起来，直说“这一对抵消了”
 *   ④ 扫完后唯一留下的值就是答案，最后逐位核对二进制
 *
 * 答案在扫描过程中不会提前出现（见 scene.ts 的 revealed 开关）。
 */
export function buildFrames(numbers: number[]): AlgorithmStep[] {
  const shape = shapeInput(numbers);
  const total = shape.numbers.length;
  const entries = countEntries(numbers);
  const xorSteps = accumulate(numbers);
  const width = bitWidthFor(...numbers, ...xorSteps.map((step) => step.accumulator), 0);
  const validity = detectValidity(shape);
  const rules = ruleNodes(`输入数组 nums（共 ${total} 个）`);
  const radius = laneRadius(numbers, total);
  const summaryTitleNode = textAnchor({
    id: summaryTitle.id,
    text: summaryTitle.text,
    x: SUMMARY_LANE.left,
    y: SUMMARY_LANE.titleY
  });
  const steps: RawStep[] = [];

  const chips: Chip[] = entries.map((entry, order) => ({
    value: entry.value,
    count: entry.count,
    order,
    seen: 0
  }));
  const chipOf = (value: number) => chips.find((chip) => chip.value === value)!;
  const lastIndexOf = (value: number, before: number): number => {
    for (let index = before - 1; index >= 0; index -= 1) {
      if (numbers[index] === value) {
        return index;
      }
    }
    return -1;
  };

  // ---------- 0. 规则：先让观众知道“为什么要异或” ----------
  steps.push(
    pack(
      {
        title: '先弄清规则',
        description: '进入循环前先把两条异或规则摆出来：相同数字异或为 0，与 0 异或保持不变。',
        narration: `因为成对的数字异或后都会变成 0，所以把 ${total} 个元素全部异或起来，最后只会剩下那个没配对的值。`,
        operation: 'init',
        anchors: ['init'],
        variables: { ans: 0, n: total }
      },
      {
        nodes: [
          formulaNode('准备：ans = 0，从第一个元素开始读'),
          ...rules,
          summaryTitleNode,
          ...arrayNodes(numbers, { focus: null, readUpTo: 0, total, radius }),
          accumulator(0, 'current', '从 0 开始'),
          ...bitNodes({ value: 0, count: width }),
          ...summaryNodes(chips)
        ],
        labels: [
          {
            id: 'lbl-acc-init',
            targetId: 'acc',
            text: '累计异或 ans',
            detail: '从 0 开始，读一个异或一个',
            position: 'top',
            variant: 'callout',
            tone: 'accent'
          }
        ],
        notes: ['读一个异或一个', `数组共 ${total} 个元素`],
        metrics: xorMetrics({ read: 0, total, paired: 0, accumulator: 0 })
      }
    )
  );

  // ---------- 每读入一个元素 ----------
  xorSteps.forEach((step, index) => {
    const seenBefore = chipOf(step.value).seen;
    chipOf(step.value).seen = step.seen;
    const flipped = changedBits(step.before, step.accumulator, width);

    steps.push(
      pack(
        {
          title: `读入第 ${index + 1} 个元素`,
          description: `读取 nums[${index}] = ${step.value}，把它异或进累计器 ans。`,
          narration:
            flipped.length > 0
              ? `${step.before} ⊕ ${step.value} = ${step.accumulator}：${step.before} 和 ${step.value} 在从低位数第 ${flipped.map((bit) => bit + 1).join('、')} 位上不同，异或后这些位翻转（见高亮点）。`
              : `${step.before} ⊕ ${step.value} = ${step.accumulator}：这一位没被翻转，说明读到的值是 0，与 0 异或不会改变 ans。`,
          operation: 'read',
          anchors: ['loop', 'xor'],
          variables: { i: index, x: step.value, ans: step.accumulator }
        },
        {
          nodes: [
            formulaNode(`${step.before} ⊕ ${step.value} = ${step.accumulator}`),
            ...rules,
            summaryTitleNode,
            ...arrayNodes(numbers, { focus: index, readUpTo: index, total, radius }),
            accumulator(step.accumulator, 'current', toBinary(step.accumulator, width)),
            ...bitNodes({ value: step.accumulator, count: width, changed: flipped }),
            ...summaryNodes(chips)
          ],
          arrows: [
            readArrow({ index, total, value: step.value, before: step.before, after: step.accumulator })
          ],
          labels: [
            accumulatorCaption({
              text: `ans = ${step.accumulator}`,
              detail: `${step.before} ⊕ ${step.value} = ${step.accumulator}`,
              tone: 'accent'
            })
          ],
          notes: [`第 ${index + 1}/${total} 个`, `读入 ${step.value}`],
          metrics: xorMetrics({
            read: index + 1,
            total,
            paired: step.pairedPrefix,
            accumulator: step.accumulator
          })
        }
      )
    );

    // 这一读让某个值凑成了对：单独一帧强调“抵消”
    if (seenBefore === 1 && step.seen >= 2) {
      const partner = lastIndexOf(step.value, index);
      steps.push(
        pack(
          {
            title: `${step.value} 这一对抵消了`,
            description: `nums[${index}] 和它前面出现过的 ${step.value} 凑成一对，两者在 ans 中互相抵消。`,
            narration: `第 ${partner >= 0 ? partner + 1 : index + 1} 个和第 ${index + 1} 个都是 ${step.value}：同一个数异或两次得 0，这一对相互抵消，从 ans 里彻底消失，之后不会再影响结果。`,
            operation: 'match',
            anchors: ['xor'],
            variables: { pair: `${step.value}×2`, ans: step.accumulator }
          },
          {
            nodes: [
              formulaNode(
                partner >= 0
                  ? `第 ${partner + 1}、${index + 1} 个都是 ${step.value} → 抵消`
                  : `${step.value} ⊕ ${step.value} = 0 → 抵消`
              ),
              ...rules,
              summaryTitleNode,
              ...arrayNodes(numbers, {
                focus: index,
                readUpTo: index,
                pairIndexes: partner >= 0 ? [partner, index] : [index],
                total,
                radius
              }),
              accumulator(step.accumulator, 'current', toBinary(step.accumulator, width)),
              ...bitNodes({ value: step.accumulator, count: width }),
              ...summaryNodes(chips)
            ],
            arrows: partner >= 0 ? [pairArrow({ left: partner, right: index, total })] : [],
            labels: [
              accumulatorCaption({
                text: `ans = ${step.accumulator}`,
                detail: `${step.value} 已抵消`,
                tone: 'neutral'
              })
            ],
            notes: ['同一数字异或两次 = 0', `已抵消 ${step.pairedPrefix} 对`],
            metrics: xorMetrics({
              read: index + 1,
              total,
              paired: step.pairedPrefix,
              accumulator: step.accumulator
            })
          }
        )
      );
    }
  });

  // ---------- 扫完：唯一元素留在累计器 ----------
  const answer = validity.ok && validity.single !== undefined ? validity.single : numbers[0];
  const answerIndex = numbers.indexOf(answer);
  const pairedCount = chips.filter((chip) => chip.count > 1).length;

  steps.push(
    pack(
      {
        title: '剩下的就是答案',
        description: `数组扫描结束，累计器里只剩下没有配对成功的 ${answer}。`,
        narration: `${pairedCount} 组配对各自抵消成 0，0 与任何数异或都不改变对方；只有 ${answer} 找不到同伴，于是它原样留在 ans 里。`,
        operation: 'done',
        anchors: ['return'],
        variables: { ans: answer }
      },
      {
        nodes: [
          formulaNode(`全部读完：ans = ${answer}，成对数已抵消`),
          ...rules,
          summaryTitleNode,
          ...arrayNodes(numbers, { focus: null, readUpTo: total, answerIndex, total, radius }),
          accumulator(answer, 'done', toBinary(answer, width)),
          ...bitNodes({ value: answer, count: width }),
          ...summaryNodes(chips, true)
        ],
        labels: [
          {
            id: 'lbl-answer',
            targetId: `a${answerIndex}`,
            text: `答案 ${answer}`,
            detail: '只有它没被抵消',
            position: 'top',
            variant: 'callout',
            tone: 'accent'
          },
          accumulatorCaption({ text: 'ans 就是答案', detail: '成对数全部抵消', tone: 'accent' })
        ],
        notes: ['全部读完了', `${pairedCount} 组配对已抵消`],
        metrics: xorMetrics({ read: total, total, paired: pairedCount, accumulator: answer })
      }
    )
  );

  // ---------- 收尾：按位核对 ----------
  const oneBits = Array.from({ length: width }, (_, bitIndex) => bitIndex).filter(
    (bitIndex) => ((answer >>> bitIndex) & 1) === 1
  );
  steps.push(
    pack(
      {
        title: '返回答案',
        description: `返回 ans = ${answer}；收尾高亮值为 1 的二进制位，便于逐位核对。`,
        narration:
          oneBits.length > 0
            ? `最终 ${answer} 的二进制里，从低位数第 ${oneBits.map((bit) => bit + 1).join('、')} 位是 1；这些位上的 1 在输入里出现奇数次，无法两两配对，所以留了下来。`
            : `${answer} 的二进制全是 0（答案为 0）；输入里的所有位都出现了偶数次，被两两抵消干净。`,
        operation: 'return',
        anchors: ['return'],
        variables: { result: answer, bits: toBinary(answer, width) }
      },
      {
        nodes: [
          formulaNode(`return ${answer}　（二进制 ${toBinary(answer, width)}）`),
          ...rules,
          summaryTitleNode,
          ...arrayNodes(numbers, { focus: null, readUpTo: total, answerIndex, total, radius }),
          accumulator(answer, 'done', `return ${answer}`),
          ...bitNodes({ value: answer, count: width, changed: oneBits }),
          ...summaryNodes(chips, true)
        ],
        labels: [
          accumulatorCaption({
            text: `ans = ${answer}`,
            detail: `二进制 ${toBinary(answer, width)}`,
            tone: 'accent'
          })
        ],
        notes: ['高亮的位就是 1', '函数返回答案'],
        metrics: xorMetrics({ read: total, total, paired: pairedCount, accumulator: answer })
      }
    )
  );

  return steps.map((step, id) => ({ id, ...step }));
}

export { MAX_LENGTH, LEGEND };
