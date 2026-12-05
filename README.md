# ci-lab

[![CI](https://github.com/more-so/ci-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/more-so/ci-lab/actions/workflows/ci.yml)

一个用来练习 CI/CD 的最小 TypeScript 库：自带 lint、类型检查、单元测试和构建，
让流水线上每一步都有真实内容可跑，而不是只有 `echo`。

## 本地怎么跑

```bash
pnpm install          # 安装依赖
pnpm lint             # 代码风格
pnpm typecheck        # 类型检查
pnpm test             # 单元测试
pnpm build            # 编译到 dist/
pnpm check            # 以上四步一次跑完
```

## 流水线跑什么

`.github/workflows/ci.yml` 定义了两段：

| Job | 何时跑 | 做什么 |
|---|---|---|
| `quality` | push / PR | 在 Node 20 和 22 上各跑一遍 lint → 类型检查 → 测试 |
| `build` | `quality` 通过后 | 编译出 `dist/` 并作为 artifact 上传，保留 7 天 |

三条设计要点：

- `pnpm install --frozen-lockfile`：lockfile 与 `package.json` 不一致时直接失败，
  避免"本地能跑、CI 上依赖版本变了"。
- `concurrency` + `cancel-in-progress`：同一分支连推多次，只保留最新一次运行。
- `permissions: contents: read`：流水线默认只读代码，最小权限。

main 已开分支保护：必须走 PR，且上面三个检查全绿才能合入。详见 [docs/ci-cd.md](docs/ci-cd.md)。

## 目录

```
src/          库的源码（text-stats.ts 是全部实现）
test/         vitest 单元测试
.github/      workflow 定义
```

## 下一步（还没做）

- CD：按 tag 或手动触发，把 `dist` 部署到目标环境
- 本机自托管 runner：让流水线真的在这台电脑上执行