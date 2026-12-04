# 发布流程

一次发版 = 把 dev 攒下的改动合成 **一个** 干净提交落进 main、打 tag、发 npm、重建 dev。
下面每一步都可以直接照抄，只在尖括号处换成本次版本号。

> 全程只用 **系统 Git**（`C:\Program Files\Git\bin\git.exe`）。DSH 自带的 git 没有
> Git Credential Manager，`push` 会报 `could not read Username for 'https://github.com'`。

## 0. 发版闸门（在 dev 上）

```bash
cd /d/<你的仓库路径>/dsh-keep-fit
git status                     # 必须干净
git log --oneline origin/main..HEAD   # 看这次要发什么
build.bat                      # tsc + 构建 + 全部自检，必须全绿
```

`build.bat` 里的 `release-check` 会顺手核对：根清单与 `scripts/package.json` 的
版本号/包名/`engines.dsh` 是否一致、CHANGELOG 有没有对应条目、tag 是不是已经存在、
peer 范围能不能匹配当前的 `@deepseek-ai/dsh-client-ui-layout` 版本。

## 1. 合并到 main、改版本号、写 CHANGELOG

```bash
git checkout main
git merge --squash dev          # 只留一个提交，不产生 merge commit
```

两处 `package.json` 的版本号必须一起改（根清单是给插件市场校验用的，`scripts/` 才是
npm 发布用的）：

- `package.json` → `version`
- `scripts/package.json` → `version`
- 两个文件的 `engines.dsh` 保持一致（一处改了另一处忘改是真实踩过的坑）

CHANGELOG：把 `## [未发布]` 改成 `## [<版本号>] - YYYY-MM-DD`，分类用
`### 新增 / ### 变更 / ### 修复 / ### 安全`，保留顶部的链接区。

## 2. 一个提交 + 打 tag

```bash
git add -A
git commit -F - <<'MSG'
chore(release): 版本<版本号>

- 主要变更一
- 主要变更二
MSG
git tag -a v<版本号> -m "v<版本号>"
```

规矩：

- **一个版本只有一个提交**，所以用 `merge --squash`，不要 `merge --no-ff`。
- tag 在提交之后打；**打上之后不要再 `--amend`**（tag 会指回旧提交，等于 tag 与已发布内容脱节）。
- 想改提交信息就先 `git tag -d v<版本号>`，改完再重新打。

## 3. 发 npm（在推送之前）

```bash
cd scripts
npm publish --dry-run           # 先看打进去的 11 个文件对不对
npm publish
cd ..
npm view @langdex/dsh-keep-fit version dist.tarball
curl -X PUT https://registry.npmmirror.com/@langdex/dsh-keep-fit/sync   # 触发国内镜像同步
```

要点：

- 账号开着 2FA 时，普通口令或浏览器授权都不行，必须用 **Automation（bypass 2FA）token**。
  `--otp=` 一次性口令只在当次有效；token 可用
  `--//registry.npmjs.org/:_authToken=` 临时传入，不要写进仓库。
- 勾了 bypass 的 token 会走 npm 的 **staged** 流程：发布后先出现 `0.0.0-stage` 占位包，
  几分钟后才变正常版本。占位版本删不掉，但 `latest` 会指向新版本，不用管它。
- 发布失败（EOTP / E403）时仓库状态没有任何副作用，修好凭据重跑即可。

**为什么 npm 在推送之前**：发布失败时本地还能改版本号、重打 tag，远端历史不用重写；
反过来如果先推了远端再发布失败，就会留下一个「远端有 tag、npm 上没有」的版本。

## 4. 推送 main 与 tag

```bash
"/c/Program Files/Git/bin/git.exe" -c credential.interactive=false push origin main
"/c/Program Files/Git/bin/git.exe" -c credential.interactive=false push origin refs/tags/v<版本号>
git rev-parse main origin/main   # 两个 hash 必须相同
```

## 5. 重建 dev

```bash
git checkout dev
git branch -D dev 2>/dev/null || true     # 删掉旧的开发分支
git checkout main
git checkout -b dev
git rev-parse main dev                    # 两个 hash 必须相同
```

`git branch -D` 只能删「不在当前分支上」的分支，所以要先切走；删之前确认
`git log origin/main..dev` 是空的（都合并进去了）。

## 6. 可选：插件市场条目

改了 `description` / `screenshots` / `icon` 才需要更新市场条目。仓库里留了一份副本
`docs/marketplace.yml`，把它复制成市场仓库的 `data/plugins/Langdex__dsh-keep-fit.yml` 提 PR；
提 PR 只加这一份 yml，别动 README
（那是 `node scripts/generate-readme.mjs` 生成的）。
