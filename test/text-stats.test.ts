import { describe, expect, it } from 'vitest';
import { charFrequency, slugify, topWords, wordCount, words } from '../src/index.js';

describe('words', () => {
  it('把标点和空白当作分隔符', () => {
    expect(words('Hello, world!  CI/CD 是  好的')).toEqual([
      'hello',
      'world',
      'ci',
      'cd',
      '是',
      '好的',
    ]);
  });

  it('空文本返回空数组', () => {
    expect(words('')).toEqual([]);
  });
});

describe('wordCount', () => {
  it('统计单词数', () => {
    expect(wordCount('a b c')).toBe(3);
  });

  it('只有标点时为零', () => {
    expect(wordCount('，。！？')).toBe(0);
  });
});

describe('charFrequency', () => {
  it('忽略空白并归一大小写', () => {
    const freq = charFrequency('a A b');
    expect(freq.get('a')).toBe(2);
    expect(freq.get('b')).toBe(1);
    expect(freq.has(' ')).toBe(false);
  });
});

describe('topWords', () => {
  it('按次数降序，次数相同按字典序', () => {
    expect(topWords('b a a c b a', 2)).toEqual([
      { word: 'a', count: 3 },
      { word: 'b', count: 2 },
    ]);
  });

  it('limit 非正数返回空数组', () => {
    expect(topWords('a a', 0)).toEqual([]);
  });
});

describe('slugify', () => {
  it('合并分隔符并去掉首尾连字符', () => {
    expect(slugify('  Hello, CI/CD World!  ')).toBe('hello-ci-cd-world');
  });

  it('保留中文', () => {
    expect(slugify('科贝 智色')).toBe('科贝-智色');
  });
});