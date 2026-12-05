# CI 流程说明

这份文档解释 `D:\ci-lab` 这条流水线每一步在做什么，以及为什么这样配。

## 一次 push 之后发生了什么

```
你 push 代码
   │
   ├─ GitHub 收到推送，检查 .github/workflows/ci.yml
   │
   ├─ Job 1「质量检查」创建 2 个并行任务（Node 20 / Node 22）
   │     1. 拉取代码（checkout）
   │     2. 安装 pnpm（版本由 package.json 的 packageManager 决定）
   │     3. 安装 Node，并恢复 pnpm 缓存
   │     4. pnpm install --frozen-lockfile
   │     5. pnpm lint
   │     6. pnpm typecheck
   │     7. pnpm test
   │
   └─ Job 2「构建产物」等 Job 1 全绿后开始
         1~4 同上
         5. pnpm build  → 生成 dist/
         6. 把 dist/ 作为 artifact 上传（保留 7 天）
```

任何一步失败，后面的步骤立刻停止，整次运行标红。这就是"门禁"：坏代码进不了主干。

## 关键概念对照

| 概念 | 在文件里的写法 | 含义 |
|---|---|---|
| 触发器 | `on: push / pull_request` | 什么事件会启动流水线 |
| 任务 | `jobs.quality` | 一组在**同一台机器**上顺序执行的步骤 |
| 步骤 | `steps:` 下的每一项 | 最小的执行单元 |
| 执行机 | `runs-on: ubuntu-latest` | GitHub 提供的临时虚拟机，跑完即销毁 |
| 矩阵 | `matrix.node: [20, 22]` | 一份配置跑多份，验证多版本兼容 |
| 依赖关系 | `needs: quality` | Job 2 必须等 Job 1 成功 |
| 产物 | `actions/upload-artifact` | 把构建结果留下来给后续部署用 |
| 缓存 | `cache: pnpm` | 复用依赖下载，通常省一半以上时间 |

## 三条容易踩坑的配置

**1. `--frozen-lockfile`**

CI 上不加这个参数时，`pnpm install` 发现 `package.json` 和 lockfile 对不上会**自动改写 lockfile 后继续跑**，于是"CI 绿了但跑的不是你提交的依赖版本"。加上它就会直接报错，逼你把 lockfile 一起提交。

**2. `concurrency` + `cancel-in-progress`**

连推三次会产生三次运行。`cancel-in-progress: true` 让旧的那次立刻中止，只保留最新一次——省时间、省免费额度，也避免旧版本部署覆盖新版本。

**3. `permissions: contents: read`**

不写这行时，`GITHUB_TOKEN` 默认带一堆写权限。流水线只需要读代码就不该能改代码，这是最小权限原则。

## 本地复现 CI 的方法

CI 干的事就是这四条命令，本地跑一遍即可预判结果：

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
```

`pnpm check` 会把四步一次跑完（含 build）。

## 当前状态

- ✅ 触发、lint、类型检查、测试、构建、artifact、缓存、并发取消
- ⬜ CD（部署）：下一轮再做
- ⬜ 分支保护（PR 必须通过 check 才能合并）：需要在 GitHub 网页配置，或在 `gh auth` 完成后用命令配置