import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // 忽略构建产物和依赖目录，别让 lint 去翻 node_modules
    ignores: ['dist/**', 'node_modules/**', 'coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // 练习项目里允许显式 any 之外的空接口之类的宽松写法，这里只加一条实用的
      'no-console': 'warn',
    },
  },
);