# 待合入 main 的补丁

## v1.4.1-for-main.patch

`1.4.1` 版本的全部改动，基于 `main` 的 `3128890` 生成，可直接 `git am` 应用。

**内容**

| 文件 | 说明 |
|---|---|
| `source/mods.manifest.json` | 56 → 62 个模组（新增 6 个） |
| `source/pack.json` | `versionId` → `1.4.1` |
| `source/kubejs/assets/xaerominimap/lang/zh_cn.json` | 128 条 |
| `source/kubejs/assets/xaerolib/lang/zh_cn.json` | 36 条 |
| `source/kubejs/assets/kaleidoscope_cookery/lang/zh_cn.json` | 1 条 |
| `source/kubejs/assets/README-xaero.md` | 汉化来源与维护说明 |
| `scripts/build-release.mjs` | Modrinth 模组 SHA1 / 下载链接打包时自动解析 |
| `README.md` | 版本号与更新说明 |

**新模组**

- 农夫乐事 `farmers-delight` 1.21.1-1.3.4
- 森罗物语：厨房 `kaleidoscope-cookery` 1.6.0
- 森罗物语：酒馆 `kaleidoscopetavern` 1.2.0
- 森罗物语：厨房自动化 `kaleidoscopecookery-automation` 1.0.2
- 机械动力：齿轮与酒馆 `create-gears-and-tavern` 1.1.7
- 苦力怕烟花 `creeper-firework` 2.2.0

**应用**

```bash
git checkout main
git am patches/v1.4.1-for-main.patch
```

**注意**：这 6 个新模组的 `sha1` / `size` 暂时为空，由 `scripts/build-release.mjs`
在打包时从 Modrinth API 按 `project` + `version` 自动解析并回填，
打包日志中会打印 `[resolve] ...` 行。

**校验值**

```
SHA1(patches/v1.4.1-for-main.patch) = ec1d1dc9da5552fa3bcf1a2fe7ebf476f4d9211d
```
