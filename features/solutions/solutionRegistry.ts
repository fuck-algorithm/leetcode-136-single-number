import type { CodeArtifact, Language, SolutionDefinition } from '../../types';
import { buildFrames } from './frames';
import { LEGEND } from './legend';
import { detectValidity, generateRandom, parseInput, shapeInput } from './model';

/**
 * 多语言代码与锚点。
 * 锚点按语义命名（init / loop / xor / return），换语言不会因为行号漂移而高亮错行。
 */
function codes(): Record<Language, CodeArtifact> {
  return {
    java: {
      language: 'java',
      code: `class Solution {
    // anchor:init
    public int singleNumber(int[] nums) {
        int ans = 0;
        // anchor:loop
        for (int x : nums) {
            // anchor:xor
            ans ^= x;
        }
        // anchor:return
        return ans;
    }
}`,
      anchorLineMap: {
        init: [3, 4],
        loop: [6, 8],
        xor: [8],
        return: [11]
      }
    },
    python: {
      language: 'python',
      code: `class Solution:
    # anchor:init
    def singleNumber(self, nums):
        ans = 0
        # anchor:loop
        for x in nums:
            # anchor:xor
            ans ^= x
        # anchor:return
        return ans`,
      anchorLineMap: {
        init: [3, 4],
        loop: [6, 8],
        xor: [8],
        return: [10]
      }
    },
    go: {
      language: 'go',
      code: `// anchor:init
func singleNumber(nums []int) int {
\tans := 0
\t// anchor:loop
\tfor _, x := range nums {
\t\t// anchor:xor
\t\tans ^= x
\t}
\t// anchor:return
\treturn ans
}`,
      anchorLineMap: {
        init: [2, 3],
        loop: [5, 7],
        xor: [7],
        return: [10]
      }
    },
    javascript: {
      language: 'javascript',
      code: `// anchor:init
function singleNumber(nums) {
  let ans = 0;
  // anchor:loop
  for (const x of nums) {
    // anchor:xor
    ans ^= x;
  }
  // anchor:return
  return ans;
}`,
      anchorLineMap: {
        init: [2, 3],
        loop: [5, 7],
        xor: [7],
        return: [10]
      }
    }
  };
}

/**
 * 本题只有一种解法（异或），但把三个典型输入做成样例，
 * 让用户第一眼就能看到“成对相邻”和“成对分散”两种形态。
 */
export function createSolutionRegistry(): SolutionDefinition[] {
  return [
    {
      id: 'solution-xor',
      name: '异或消消乐（推荐）',
      thought: [
        '题目要求：找出只出现一次的那个数，其余数都出现两次。',
        '',
        '关键性质（异或 ⊕）：',
        '  1. a ⊕ a = 0      相同的数字异或会互相抵消',
        '  2. a ⊕ 0 = a      与 0 异或不改变原值',
        '  3. 满足交换律、结合律：异或的顺序不影响结果',
        '',
        '于是把整个数组异或一遍：',
        '  所有成对出现的数字两两抵消成 0，',
        '  最后留下来的就是那个只出现一次的数。',
        '',
        '时间复杂度 O(n)：只扫一遍数组；',
        '空间复杂度 O(1)：只用一个变量 ans。',
        '',
        '观看建议：先点「播放」看完整流程，',
        '再用「下一步」在大屏上逐个看一次异或算式。'
      ].join('\n'),
      samples: [
        { id: 's1', label: '样例1 [4,1,2,1,2]', value: '[4,1,2,1,2]' },
        { id: 's2', label: '样例2 [2,2,1]', value: '[2,2,1]' },
        { id: 's3', label: '样例3 [1]', value: '[1]' },
        { id: 's4', label: '大数值', value: '[1000000,7,1000000,99999,7]' }
      ],
      codes: codes(),
      steps: buildFrames([4, 1, 2, 1, 2]),
      validateInput: parseInput,
      generateRandom
    }
  ];
}

/** 输入变化时按新数组重建步骤（快照式的分镜不依赖 UI 状态）。 */
export function buildStepsFor(numbers: number[]) {
  return buildFrames(numbers);
}

export { LEGEND, detectValidity, shapeInput };
