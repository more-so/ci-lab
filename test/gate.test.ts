import { describe, expect, it } from 'vitest';
import { wordCount } from '../src/index.js';

// 故意写错，用来观察门禁是否拦住坏代码
describe('门禁演练', () => {
  it('这个断言会失败', () => {
    expect(wordCount('a b c')).toBe(4);
  });
});
