# Module-Shop 实体出货箱附属模组

一个由玩家独立制作的 **Module-Shop 第三方附属模组**，为 Minecraft 添加可放置的实体出货箱。它依赖 Module-Shop 提供的出货规则与经济 API，不是 Module-Shop 核心模组本身。

## 版本与依赖

| 项目 | 版本 |
|---|---|
| 附属模组 | 1.1.4 |
| Minecraft | 1.21.1 |
| NeoForge | 21.1.268 |
| Module-Shop | 1.9.1（模组 ID：`module_shop`）|

## 功能

- **实体出货箱**：固定 27 格，不带等级或容量升级；库存独立于玩家的随身出货箱。
- **箱主权限**：放置者成为箱主；只有箱主可以打开或破坏。破坏时，箱内物品会掉落。
- **自动化输入**：提供 NeoForge 物品能力，允许 Create 等自动化向箱内投入物品，但不能抽取。
- **自动结算**：在游戏内每日零点结算已加载区块中的实体箱，按 Module-Shop 出货规则和经济 API 处理；无匹配规则的普通物品按每件 2 齿轮币计价，受防套利设置保护的货币物品除外。
- **收据提示**：箱主在线时，结算会显示绿色「✦ 收据 ✦」标题和黄色售出数量、收入金额，不发送聊天消息。
- **中文名称**：方块和物品名称为“实体出货箱”，可按中文名称搜索；打开界面仍显示箱主名字。

## 构建

需要 Java 21 与 Gradle 8.10.2，并使用兼容的 Module-Shop 1.9.1 JAR 编译。

- 在 MC-CODE 主仓库中，从仓库根目录运行：

  ```sh
  gradle -p module-shop-shipping-crate clean jar
  ```

- 若将本项目作为独立仓库构建，请把 Module-Shop JAR 放到 `libs/Module-Shop-1.9.1-for-NeoForge-1.21.1.jar`，再从项目根目录运行 `gradle clean jar`。该 JAR 不包含在源码包中。

构建产物：`build/libs/module-shop-shipping-crate-1.1.4.jar`。

## 验证状态

1.1.4 将加载器依赖范围放宽到 Module-Shop 1.9.1 至 2.0 以下，并保留实体出货箱修复；这不代表每个 1.x 小版本都已实测兼容。当前环境没有 Java/Gradle，故尚未完成针对 1.9.1 的重新编译与游戏内兼容验证；需通过仓库 GitHub Actions 构建后再确认。实体箱放置的游戏内行为也仍待验证。

## 许可证

MIT，详见 [`LICENSE`](LICENSE)。
