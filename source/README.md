# 整合包源码

这是「重生之搞机之王」的可编辑源文件，成品 `.mrpack` 在仓库的 **Releases** 页面下载。

## 目录

```
PCL/                 PCL 启动器实例元数据
config/              模组配置（运行时生成，可改）
kubejs/              KubeJS 脚本与资源
  server_scripts/sellbox_balance_migration.js  旧自制齿轮币余额的一次性迁移
config/SellBox/                       SellBoxShop 全局价格与配置
bundled/                             整合包自带的模组 jar
shaderpacks/         光影设置存根（光影 zip 本体不随包分发）
options.txt          游戏内设置
mods.manifest.json   模组清单（65 个，含校验值 / 下载地址）
pack.json            整合包元数据（版本、加载器、材质包清单）
```

## 功能说明：SellBoxShop（1.4.4-yp）

SellBoxShop 1.6.6 提供可放置的实体出货箱，支持自动化设备向标准物品存取接口投料；有正数定价的物品会按周期自动出售。全局价格模板位于 `config/SellBox/sellbox_prices.txt`，可在游戏里手持物品使用 `/sellbox handset <价格>` 定价。箱子首次放置后要由箱主右键认领。`kubejs/server_scripts/sellbox_balance_migration.js` 只迁移尚未进入 Module-Shop 的旧版自制商店余额；从 1.4.3-yp 升级的 Module-Shop 钱包不会自动转换。

## mods.manifest.json

| 字段 | 说明 |
|---|---|
| `name` | 模组中文名（无中文别名的用原文件名） |
| `file` | 安装后路径，如 `mods/xxx.jar` |
| `originalName` | 清理后的原始文件名（不含中文前缀） |
| `sha1` / `sha256` / `size` | 文件校验值（某些 GitHub 资产使用 SHA-256） |
| `source` | `modrinth` / `curseforge` / `github`（安装时自动下载）或 `bundled`（打进 overrides） |
| `project` / `version` / `url` | Modrinth 项目 ID、版本号、直链（CurseForge 条目 `project` / `version` 留空） |

## 重新打包成 mrpack

1. 按 `mods.manifest.json` 生成 `modrinth.index.json`（文件名统一用 `originalName`，不带中文前缀）
2. `overrides/` 放入：`PCL/`、`config/`、`kubejs/`、`shaderpacks/`、`licenses/`、`options.txt`，以及 `source = bundled` 的模组 jar（放到 `overrides/mods/`；本版自带兼容补丁；SellBoxShop 通过官方 GitHub Release 下载）
3. 把 `modrinth.index.json` 和 `overrides/` 一起 zip 成 `.mrpack`（zip 内路径用 `/`，`modrinth.index.json` 必须在根目录）

## 未包含

- 存档、日志、崩溃报告
- 材质包（`options.txt` 的 `resourcePacks` 保持 `[""]`，需自行放入 `resourcepacks/`）
- Complementary Reimagined r5.10 光影 zip 本体（`shaderpacks/` 内仅保留设置存根，光影请自行下载放入）
- 原版客户端 jar（启动器自动下载）

## 本版说明（1.4.0）

- 56 个模组全部走下载源（49 个 Modrinth + 6 个 CurseForge 直链 + 1 个 GitHub Releases 直链），`bundledMods` 为 0
- 在 1.3.1 基础上新增 4 个模组：言出法随 Numen (`0.1.4.1`)、补种农作物 Replanting Crops (`5.7`)、Collective (`8.88`)、湿耕地 Wet Farmland (`1.0.0`)
- 服务器版（Release 附件 `…-1.4.0-server.zip`）：剔除 9 个纯客户端模组，共 47 个服务端模组，预装 NeoForge 21.1.268
- KubeJS 网页服务保持关闭（`enabled: false`，auth 已清空）
- 材质包引用清空（`resourcePacks: [""]`），光影 zip 不随包分发
## 1.3.1 说明

- 52 个模组全部走下载源（46 个 Modrinth + 6 个 CurseForge 直链），`bundledMods` 为 0
- 以 1.3.0 为基础卸载 2 个内容型模组：机械动力：筛子（CreateSifter）、机械动力：物品附加（Create Stuff & Additions），玩法与 YP 1.3.0 完全一致
- 保留 by 版本 7 个性能 / 修复模组：FerriteCore、ModernFix、Lithium、ImmediatelyFast、Clumps、Colorwheel、Polymorph
- 清理两个模组的专属配置：`createsifter-client.toml`、`createsifter-server.toml`、`create-stuff-additions.toml`，以及 Jade / JEI 排序文件中的残留条目
- 服务器版（Release 附件 `…-1.3.1-server.zip`）：剔除 9 个纯客户端模组（Iris、Sodium、EntityCulling、ImmediatelyFast、Colorwheel、Searchables、IMBlocker、Controlling、MouseTweaks），共 43 个模组，预装 NeoForge 21.1.268
- KubeJS 网页服务保持关闭（`enabled: false`，auth 已清空）
- 材质包引用清空（`resourcePacks: [""]`），光影 zip 不随包分发

## 1.3.0 说明

- 54 个模组全部走下载源（48 个 Modrinth + 6 个 CurseForge 直链），`bundledMods` 为 0
- 玩法以 YP 1.3.0 为基础：新增「FTB 任务」「FTB 团队」「旅人标题」「YUNG's API」
- 回归 by 版本 9 个性能优化模组：FerriteCore、ModernFix、Lithium、ImmediatelyFast、Clumps、Colorwheel、Polymorph、机械动力：物品附加（Create Stuff & Additions）、机械动力：筛子（CreateSifter）
- KubeJS 网页服务保持关闭（`enabled: false`，auth 已清空）
- 清理无对应模组的死配置：ThirstCanteen、aeronautics、sable、simulated、fiahi、offroad、thirst、terralith
- 材质包引用清空（`resourcePacks: [""]`），光影 zip 不随包分发
