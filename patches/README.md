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

**方式一：一键脚本（推荐）**

```bash
git fetch origin arena/bc919533-mc-code
git checkout arena/bc919533-mc-code
git pull
bash patches/apply-1.4.1.sh
```

脚本会自动：检查工作区 → 切到 main → 拉取 → `git am` → 核对版本与模组数 → 推送。
**它不会触发发版**（见下）。

**方式二：手动**

```bash
git checkout main
git pull
git am patches/v1.4.1-for-main.patch
git push origin main
```

**模组版本解析机制**

- 5 个模组的 `version` 留空 → 打包时取该项目在 `1.21.1 + NeoForge` 下的**最新 release**
- 苦力怕烟花固定 `2.2.0`，并已写入真实文件名 `CreeperFirework-neoforge-2.2.0.jar`
  与已知 SHA1 `083d5b56712427691999b798d2749a59a4ff0918`（Version ID `OwxZJkGR`）
- 解析结果会**覆盖清单里的文件名**，以 Modrinth 为准；原文件名另存为 `manifestName`，
  确保服务端版剔除纯客户端模组的逻辑不受影响

打包日志中会出现 `[resolve] <project> -> <version> / <filename>` 行。

**发版说明**

推送后**不会**自动发版。GitHub Actions 的触发条件是提交信息以「打包：」开头，
或手动 Run workflow。等你说改完了再执行：

```bash
git commit --allow-empty -m "打包：发布 v1.4.1"
git push origin main
```

或 GitHub → Actions → *Build & Release Modpack* → **Run workflow**。

**校验值**

```
SHA1(patches/v1.4.1-for-main.patch) = 812c85d7672ef18817277a0b1336aeb023cf76af
```
