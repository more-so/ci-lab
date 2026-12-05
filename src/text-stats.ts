/**
 * 一个小巧的文本统计库，用来给 CI 流水线提供真实的 lint / test / build 内容。
 * 这里刻意只用标准库，避免为了练习 CI 而引入运行时依赖。
 */

const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

/** 把文本切成小写单词，标点与空白都视为分隔符。 */
export function words(text: string): string[] {
  return text.toLowerCase().match(WORD_PATTERN) ?? [];
}

/** 单词总数。 */
export function wordCount(text: string): number {
  return words(text).length;
}

/** 按字符统计出现次数，忽略空白，大小写归一。 */
export function charFrequency(text: string): Map<string, number> {
  const counter = new Map<string, number>();
  for (const char of text.toLowerCase()) {
    if (/\s/u.test(char)) continue;
    counter.set(char, (counter.get(char) ?? 0) + 1);
  }
  return counter;
}

export interface WordRank {
  word: string;
  count: number;
}

/** 出现次数最多的前 limit 个单词，次数相同时按字典序排，保证结果稳定。 */
export function topWords(text: string, limit = 3): WordRank[] {
  if (limit <= 0) return [];
  const counter = new Map<string, number>();
  for (const word of words(text)) {
    counter.set(word, (counter.get(word) ?? 0) + 1);
  }
  return [...counter.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);
}

/** 把标题转成 URL 片段，非字母数字合并成一个连字符。 */
export function slugify(title: string): string {
  return title
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}