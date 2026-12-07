<div align="center">
  <img src="logo.png" width="240" alt="重生之搞机之王 Logo"/>
</div>

# 重生之搞机之王

<div align="center">

![重生之搞机之王](banner.png)

**Minecraft 1.21.1 · NeoForge 21.1.268 · 以 Create 6.0.10 为核心**

**56 个模组 · 机械动力及 13 个附属 · Tectonic 新地形 · FTB 任务系统 · 言出法随 AI 同伴**

</div>

## 下载安装

在 [Releases](../../releases) 页面下载正式版 `chongsheng-gaoji-zhiwang-1.4.1.mrpack`（或测试版 `…-1.3.0-yp.mrpack`），**直接拖进 PCL2 / HMCL** 启动器窗口，按提示确认安装即可。

**开服**：同页下载 `chongsheng-gaoji-zhiwang-1.4.1-server.zip`（服务器版，已预装 NeoForge 21.1.268 + 47 个服务端模组），解压后双击 `run.bat`（Linux 用 `./run.sh`）即可开服，需 Java 21，详见包内《开服说明.txt》。

首次启动会自动下载模组（Modrinth 直链为主，PCL2 内可切换下载源）。6 个模组（FTB Library、FTB Ultimine 连锁破坏、FTB 任务、FTB 团队、旅人标题、YUNG's API）走 CurseForge 直链，同样安装时自动下载。

## 源码

仓库主分支是整合包源码，见 [`source/`](source/)：

- `config/` — 模组配置
- `kubejs/` — 脚本与资源
- `options.txt` — 游戏设置
- `PCL/` — PCL 启动器实例元数据
- `shaderpacks/` — 光影设置存根（光影 zip 不随包分发）
- `mods.manifest.json` — 56 个模组的清单、校验值与下载地址
- `pack.json` — 版本、加载器、包图标

重新打包方法见 [`source/README.md`](source/README.md)。

## 内容

- 56 个模组：机械动力本体及 13 个附属、Tectonic + Lithostitched 新地形生成、**FTB 任务系统（任务 + 团队）与旅人标题**、性能优化（钠 / 实体剔除 / FerriteCore / ModernFix / Lithium / ImmediatelyFast / Clumps）、Colorwheel（光影兼容）、Polymorph（配方冲突修复）、小地图、JEI、KubeJS 等
- Complementary Reimagined r5.10 光影设置已含，光影 zip 本体不随包分发（需自行下载放入 `shaderpacks/`）
- KubeJS 网页服务保持关闭（安全加固）

## 1.4.1 更新说明
- **任务系统**：完善 FTB Quests 新手起程任务链（工作台合成、石器开采、言出法随 Numen AI 同伴互动、机械动力安山合金起步），配齐中文本地化
- **生存引导**：优化开局物资过渡与照明支持，降低新手摸索门槛
- **同步发版**：客户端与服务器版双端发布，支持 Java 21 一键开服与 PCL2/HMCL 快速导入

## 1.4.0 更新说明

- 新增 4 个模组（均已校验 SHA1，客户端与服务端双端可用）：
  - **言出法随 Numen (`0.1.4.1`)**：大模型驱动的 AI 生存同伴，支持自然语言交互与自主规划行动
  - **补种农作物 Replanting Crops (`5.7`)**：收割成熟作物后自动消耗掉落物中的种子补种（潜行可取消）
  - **Collective (`8.88`)**：补种农作物前置运行库
  - **湿耕地 Wet Farmland (`1.0.0`)**：延长耕地湿润保持时间并降低踩踏退化风险
- 模组总数提升至 56 个（49 Modrinth + 6 CurseForge + 1 GitHub），服务器版同步更新至 47 个服务端模组
## 1.3.1 更新说明

- 以 1.3.0 为基础，卸载 by 回归件中仅有的 2 个内容型模组：机械动力：筛子（CreateSifter）、机械动力：物品附加（Create Stuff & Additions）
- 保留 7 个性能 / 修复件：FerriteCore、ModernFix、Lithium、ImmediatelyFast、Clumps、Colorwheel、Polymorph
- 共 52 个模组（46 Modrinth + 6 CurseForge），玩法与 1.3.0-yp 完全一致
- 新增服务器版 `…-1.3.1-server.zip`（43 个服务端模组，解压即开）
- 清理两个模组的专属配置（含 Jade / JEI 中的残留条目）

## by版本（1.1.0-by · 轻量高帧版）

本分支在 1.0.0 基础上做性能和清理，**不改变玩法**：

- **新增 7 个模组**（均为 NeoForge 1.21.1 正式版，SHA1 已校验）：
  FerriteCore、ModernFix、Lithium、ImmediatelyFast、Clumps、Colorwheel、Polymorph
- Colorwheel 让 Iris 光影能和 Create 的 Flywheel 渲染共存，官方支持 Complementary Reimagined r5.7 及以上，无需额外补丁
- 清理已卸载模组遗留的配置：Cold Sweat、Thirst Was Taken、Create: Enchantment Industry、Create: Diesel Generators、Create: Factory Logistics
- KubeJS 网页服务已关闭，并清空了泄露的 auth 密钥
- 新增 `.gitignore`

> **1.1.0-by 的 `.mrpack` 已发布**：在 [Releases](../../releases) 页面下载正式版 `chongsheng-gaoji-zhiwang-1.1.0.mrpack`（或尝鲜版 `…-1.1.0-by.mrpack`），拖进 PCL2 / HMCL 安装即可。

## 提交与更新规范

### 分支与版本定位

| 分支 | 用途 | 发布版本类型 |
|---|---|---|
| `main` | 正式内容主线 | **正式版**（版本号无后缀，如 `v1.1.0`）|
| `by版本` | 轻量高帧测试线 | **测试版**（版本号须带 `-by` 等后缀）|
| `YP` | 特色内容测试线 | **测试版**（版本号须带 `-beta` / `-test` 等后缀）|

- **非 `main` 分支发布的版本一律视为测试版**：版本号必须带测试后缀（`-by` / `-beta` / `-alpha` / `-test` / `-rcN` / `-dev`），宣传站会自动标记为「测试版」并折叠展示。
- 正式版只能从 `main` 分支发布。

### 版本发布 Checklist

1. 更新 `source/pack.json` 的 `versionId`（与 Release tag 保持一致）
2. 同步更新 `source/mods.manifest.json`（结构 `{minecraft, neoforge, mods:[…]}`）——宣传站与 AI 助手「大鹏鸟」的实时数据源，漏更会导致网站显示 0 个模组
3. Release tag 格式：`v<versionId>[测试后缀]`
4. Release 必须附带 `.mrpack` 文件，文件名用 ASCII：`chongsheng-gaoji-zhiwang-<版本>[后缀].mrpack`
5. Release 说明（body）必须包含一行 SHA1 校验值，格式：``SHA1：`<40位十六进制>` ``（宣传站下载页与 AI 助手自动抓取展示）
6. 说明正文用 `- ` 列表逐条写更新内容（宣传站更新时间线直接渲染该列表）

### 提交规范

- 提交信息用中文，格式为「类型：描述」，类型包括：`新增` / `修复` / `调整` / `清理` / `文档` / `打包`
- 一次提交只做一件事；打包发版单独提交
- 材质包不随包分发：`pack.json` 的 resourcepacks 保持 `[]`、`options.txt` 的 resourcePacks 保持 `[""]`

### 宣传站自动同步（无需手工维护）

官网 [wecccfk.github.io](https://wecccfk.github.io) 实时读取本仓库数据：

- Releases API（版本号 / 日期 / 排序 / 下载直链 / SHA1）→ 下载页（每 5 分钟自动刷新）+ 更新日志
- `pack.json` / `mods.manifest.json`（raw 实时读取）→ 首页徽章 + 模组图鉴 + AI 助手「大鹏鸟」
- 发布新 Release / 推送 main 后，访客侧几分钟内全站自动跟进，无需改动网站
