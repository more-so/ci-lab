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

## 门禁：main 分支保护

main 上已经开了保护，规则如下：

| 规则 | 效果 |
|---|---|
| 必须走 Pull Request | 直接 `git push origin main` 会被拒绝 |
| 必须通过 3 个检查 | 质量检查 (node 20)、质量检查 (node 22)、构建产物 全绿才能合并 |
| 必须与 main 同步 | 分支落后时要先 rebase/merge，避免"green 了但合进去冲突" |
| 禁止强推、禁止删分支 | 防止历史被改写 |
| 管理员也受约束 | `enforce_admins` 已打开，自己也不能绕 |

### 日常开发流程

```bash
git checkout -b feat/xxx        # 1. 开分支
#   改代码
git commit -am "feat: ..."      # 2. 提交
git push -u origin feat/xxx     # 3. 推送分支
gh pr create --fill             # 4. 开 PR
gh pr checks --watch            # 5. 等检查
gh pr merge --squash --delete-branch   # 6. 全绿后合并
```

### 临时关掉门禁（紧急修复时）

```bash
# 关闭
gh api -X DELETE repos/more-so/ci-lab/branches/main/protection
# 改完再按上面的规则重新打开（参数见 git 历史或本文档）
```

## 踩过的坑

**1. 令牌缺少 workflow 权限**

GitHub 不允许普通访问令牌创建或修改 `.github/workflows/*`，push 时会被拒：

```
refusing to allow a Personal Access Token to create or update workflow
`.github/workflows/ci.yml` without `workflow` scope
```

解决：`gh auth refresh -h github.com -s workflow`，重新授权一次。

**2. 管理员默认不受分支保护约束**

第一次设保护时 `enforce_admins` 是 false，结果直接推 main 竟然成功了，还带着一个失败测试。
所以必须显式打开 `enforce_admins`，否则"门禁"只对协作者有效。

**3. TypeScript 7 与 typescript-eslint 不兼容**

`typescript-eslint` 报 `does not support TS 7.0`，把 TypeScript 固定到 6.x 即可。

**4. npm 官源慢导致 pnpm 卡住**

安装依赖时用 `--registry=https://registry.npmmirror.com` 临时换镜像，锁文件里不会写入镜像地址，
CI 上仍走官方源，不受影响。

## 当前状态

- ✅ 触发、lint、类型检查、测试、构建、artifact、缓存、并发取消
- ✅ 分支保护 + 三个必需检查 + 管理员同受约束
- ⬜ CD（部署）：下一轮再做
- ⬜ 本机自托管 runner：下一轮再做