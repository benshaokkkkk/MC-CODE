<div align="center">
  <img src="logo.png" width="240" alt="重生之搞机之王 Logo"/>
</div>

# 重生之搞机之王

<div align="center">

![重生之搞机之王](banner.png)

**Minecraft 1.21.1 · NeoForge 21.1.268 · 以 Create 6.0.10 为核心**

**69 个模组 · 机械动力农耕自动化 · 森罗物语酒馆美食线 · Tectonic 新地形 · FTB 任务系统 · Module-Shop 齿轮币交易与实体出货箱**

</div>

## 下载安装

在 [Releases](../../releases) 页面下载正式版或测试版整合包，**直接拖进 PCL2 / HMCL** 启动器窗口，按提示确认安装即可。测试版 `1.4.6-yp` 已发布，包含 Module-Shop 1.9.1 出货箱内容、Create: Integrated Farming，以及雪林溪谷/机械工坊世界加载背景。

**开服**：正式版下载 `chongsheng-gaoji-zhiwang-1.4.2-server.zip`；使用测试版客户端时，下载与该版号相同的 `chongsheng-gaoji-zhiwang-1.4.6-yp-server.zip`。解压后双击 `run.bat`（Linux 用 `./run.sh`）即可开服，需 Java 21，详见包内《开服说明.txt》。

首次启动会自动下载模组（Modrinth 直链为主，PCL2 内可切换下载源）。7 个模组（含 Create: Integrated Farming，以及 FTB Library、FTB Ultimine、FTB 任务、FTB 团队、旅人标题、YUNG's API）走 CurseForge 直链，同样安装时自动下载。

## 手机游玩（安卓）

可以用 **FCL** 或 **Zalith Launcher 2** 导入 `.mrpack` 游玩，注意：

1. 渲染器选 **MobileGlues**（FCL 需另装 MobileGlues 插件）。钠不支持 GL4ES / ANGLE，选错会黑屏或闪退
2. 内存至少给 3G，建议 4G 以上；手机发热会明显掉帧
3. 整合包自带的「兼容补丁」会自动识别手机：
   - 自动停用 Reflex（手机渲染器不支持它需要的 GPU 计时功能）
   - 让输入法冲突修复（IMBlocker）改用空实现，避免点开聊天框闪退
   - 第一次启动时自动关闭光影、渲染距离调到 6、帧率上限 60
4. GGTU 在手机显卡上会自动关闭，不用管
5. 光影在手机上基本跑不动，iterationT 更别开
6. 还是闪退的话，可以把 `mods/` 里的 `reflex-neoforge-…`、`NeoForgeGGTU-…`、`IMBlocker-…` 三个文件删掉（都是电脑端的优化件，删了不影响存档和联机）

## 源码

仓库主分支是整合包源码，见 [`source/`](source/)：

- `config/` — 模组配置
- `kubejs/` — 脚本与资源
- `options.txt` — 游戏设置
- `PCL/` — PCL 启动器实例元数据
- `shaderpacks/` — 光影设置存根（光影 zip 不随包分发）
- `mods.manifest.json` — 69 个模组的清单、校验值与下载地址
- `bundled/` — 整合包自带的模组 jar（Module-Shop、出货箱附属模组与兼容补丁；兼容补丁源码见 [`compat-mod/`](compat-mod/)）
- `pack.json` — 版本、加载器、包图标

重新打包方法见 [`source/README.md`](source/README.md)。

## 内容

- 69 个模组：机械动力本体及 14 个附属（含 Create: Integrated Farming）、森罗物语（厨房 / 酒馆 / 厨房自动化）+ 农夫乐事、苦力怕烟花、Tectonic + Lithostitched 新地形生成、**FTB 任务系统（任务 + 团队）与旅人标题**、Module-Shop 交易与经济系统及共享出货箱方块、性能优化（钠 / 实体剔除 / FerriteCore / ModernFix / Lithium / ImmediatelyFast / Clumps）、GGTU 超分辨率与插帧、Reflex 低延迟、Better Loading Screen（世界加载进度）、Colorwheel（光影兼容）、Polymorph（配方冲突修复）、小地图、JEI、KubeJS 等
- 光影 zip 本体不随包分发（需自行下载放入 `shaderpacks/`）：
  - Complementary Reimagined r5.10（设置已含）
  - iterationT 3.2（作者 Tahnass，官方下载 <https://www.minegraph.cn/shaderpacks/12>；画面很好但很吃显卡，建议配合 GGTU 使用，不支持 Mac）
- KubeJS 网页服务保持关闭（安全加固）

## 1.4.6-yp 测试版｜世界加载背景与集成农耕

- 世界加载时随机显示雪林溪谷或机械工坊截图；Better Loading Screen NeoForge 1.21.1 负责加载进度显示。NeoForge 最早期启动窗口仍是原版画面。
- 新增 Create: Integrated Farming 1.4.4（适配 Create 6.0.10）；Create: Dragons Plus 与 Farmer's Delight 前置已在包内。
- 延续 Module-Shop 1.9.1 随身/实体出货箱、独立库存、每日结算及箱主权限等 1.4.6 内容。
- `.mrpack` 与服务器包已由 GitHub Actions 构建并发布；兼容补丁已编译，游戏内画面仍待实际启动验证。

## 1.4.5-yp 测试版｜Module-Shop 1.9.1 与出售架定制

- Module-Shop 核心更新至 1.9.1；实体出货箱附属更新至 1.1.4，GitHub Actions 已成功重编核心和附属并刷新清单。
- “每日商店”改名为“出售架”，商品直接展示，不再翻牌或手动刷新；购买数量移除 999 上限。
- “每日收购”改名为“高价收购”，移除手动刷新；收购数量移除 999 上限。
- 保留实体出货箱与随身出货箱的分离、箱主权限、Create 只进不出和收据式结算提示。
- JAR 与 `1.4.5-yp` 清单已通过 CI 更新；完整 `.mrpack` / 服务器包发布流程以及游戏内兼容测试尚未执行。

## 1.4.4-yp 测试版｜Module-Shop 实体出货箱修复版

- Module-Shop 实体出货箱附属模组 1.1.3：实体箱使用独立固定 27 格库存，箱主权限独立；Create 自动化只可投入物品，不可抽取。
- 实体箱名称固定为“实体出货箱”并支持中文搜索；界面仍显示箱主名字。
- 结算显示绿色「✦ 收据 ✦」标题和黄色售出数量、收入金额，不发送聊天消息。
- 修复实体箱放置时因对固定长度槽位列表执行 add 而崩溃的问题。
- 与 `1.4.3-yp` 为平辈独立测试版本；不包含存档/钱包迁移承诺。实际游戏放置验证仍待完成。

## 1.4.3-yp 测试版｜Module-Shop 齿轮币交易

- 使用 Module-Shop 1.8.5 替换自制商店，货币显示名为“齿轮币”；保留玩家独立虚拟钱包与服务端权威交易。
- 预置粗铁矿 / 粗铜 / 粗金 / 钻石购买项，以及铁锭 / 金锭 / 钻石收购项。管理入口为 `/shop admin`，玩家可用 `/shop` 或模组按键打开。
- 旧版 `cszwGearCoins` 余额会在玩家首次登录时迁移至新钱包。购买物品进入背包，背包满时转入邮箱。
- 整合包默认模板：[`source/config/moduleshop/shop_config.json`](source/config/moduleshop/shop_config.json)；货币名与交易上限：[`source/config/module_shop-common.toml`](source/config/module_shop-common.toml)。新世界自动应用；既有世界需由管理员从 `/shop admin` 导入模板。
- 移除言出法随 Numen；添加 Module-Shop 及客户端所需 AtomLib（客户端依赖会随整合包自动下载，服务器包不含 AtomLib）。

## 1.4.2 更新说明

- 新增 2 个画面 / 手感优化模组（仅客户端，服务器版不含）：
  - **GGTU (`1.2.4`)**：超分辨率 + 插帧，开光影时用较低分辨率渲染再放大，显卡吃紧时帧数明显提升；需钠 + Iris，不认识的显卡（比如手机）会自动关闭
  - **Reflex 低延迟 Reflex AntiLag (`1.1.6`)**：帧节奏控制，降低鼠标到画面的延迟
- 新增**整合包自带「兼容补丁」**（`cszw_compat`，源码在 `compat-mod/`）：Reflex 遇到不支持的显卡 / 手机渲染器时自动停用，不再闪退；手机上 IMBlocker 改用空实现；手机首次启动自动关闭光影并调低画质
- **汉化**：新增 24 个模组的简体中文补丁共 1426 条（JEI、Xaero 世界地图、FTB 任务 / 团队 / 连锁破坏、Tectonic、钠、ModernFix、Collective、Ponder 等），只补模组缺的条目，不覆盖原有翻译
- 新增 iterationT 3.2 光影的下载说明（光影本体不随包分发）
- 新增「手机游玩」说明
- 模组总数 65 个（57 Modrinth + 6 CurseForge + 1 GitHub + 1 自带），服务器版 53 个服务端模组

## 1.4.1 更新说明

- 新增 6 个模组（NeoForge 1.21.1，客户端与服务端双端可用）：
  - **农夫乐事 Farmer's Delight (`1.21.1-1.3.4`)**：经典田园烹饪与农作扩展，锅具 / 砧板 / 丰富食材
  - **森罗物语：厨房 Kaleidoscope Cookery (`1.6.0`)**：沉浸式烹饪，炒锅、汤锅、蒸笼、茶壶与菜品品质系统
  - **森罗物语：酒馆 Kaleidoscope Tavern (`1.2.0`)**：葡萄藤架、压榨桶、橡木桶陈酿与调酒摇壶
  - **森罗物语：厨房自动化 (`1.0.2`)**：动力臂 / 机械锯接管厨房工作台，配合机械动力实现全自动出餐
  - **机械动力：齿轮与酒馆 Create: Gears and Tavern (`1.1.7`)**：用机械动力自动化酒馆酿造全流程（采摘 → 压榨 → 灌装 → 分拣）
  - **苦力怕烟花 Creeper Firework (`2.2.0`)**：苦力怕爆炸化作无害烟花，可配置是否破坏地形 / 伤害生物
- 新增 **KubeJS 汉化补丁**（`kubejs/assets/`），不覆盖模组本体、只补缺失条目：
  - Xaero 小地图补 128 条、XaeroLib 补 36 条（官方中文缺失的选项、信息显示管理器、指路石路径点等）
  - 森罗物语：厨房补 1 条（生竹筒饭的描述）
  - 其余新增模组官方已内置完整简体中文，无需补丁
- 模组总数提升至 62 个（55 Modrinth + 6 CurseForge + 1 GitHub）
- 打包脚本增强：Modrinth 模组的 `sha1` / `size` / 下载直链可在打包时按 `project` + `version` 自动从 Modrinth API 解析回填，避免手写 URL 出错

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
