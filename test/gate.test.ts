import { describe, expect, it } from 'vitest';
import { wordCount } from '../src/index.js';

describe('门禁演练', () => {
  it('断言修正后应当通过', () => {
    expect(wordCount('a b c')).toBe(3);
  });
});
