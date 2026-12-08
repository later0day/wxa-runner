# 保存的历史发布包

这些包用于复跑本仓库的历史功能，根目录 package.json 通过 `file:` 引用。

| 文件 | 发布来源 | SHA-512（base64） |
| --- | --- | --- |
| `unplugin-wxa-runner-0.1.1.tgz` | `https://registry.npmmirror.com/@open-wxa/unplugin-wxa-runner/-/unplugin-wxa-runner-0.1.1.tgz` | `784HeU27COW5FNvA63wrbpAhwu+m7vspwaOldFEPIgtZjX14booI1nEDk0bKZ6w1hpRBD42RY0UMKI6DDcGIXg==` |
| `wxa-inspector-0.1.0.tgz` | `https://registry.npmmirror.com/@open-wxa/wxa-inspector/-/wxa-inspector-0.1.0.tgz` | `DRJfio39WtgemwLCCMn0BMdr7nxvUtxoWoLKUuLpodsPRVEYjmcVNgUIl+UMuqQ2YTRaIQpzaAKx59dM3I3aAA==` |

2026-12-09 的复测中，官方 registry 查询 `@open-wxa/unplugin-wxa-runner` 返回 404；下载的 0.1.1 tarball 校验值与镜像版本元数据中的 dist.integrity 一致。包未修改。插件要求 Node.js ^20.19.0 或 >=22.12.0。

真实 Vue 3 构建及插件热更新回归见 `tests/fixtures/uni-app`、`tests/e2e/uniAppDocs.test.ts`，准备命令为 `pnpm test:docs:prepare`。
