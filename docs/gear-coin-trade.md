# 齿轮币交易（gear-coin-trade）

> 检索关键词：**齿轮币交易、虚拟钱包、齿轮币商店、gear-coin-trade**
> 版本：`1.4.3-yp` 测试版；基于正式版 `1.4.2`。这是当前交易系统的唯一功能说明入口。

## 系统组成

- `source/kubejs/startup_scripts/gear_coin_trade.js`：仅在客户端启动阶段注册 V 按键。
- `source/kubejs/client_scripts/gear_coin_trade.js`：V 键处理、商店列表、商品详情、数量输入、余额/不足提示、Esc 逐层退出。
- `source/kubejs/server_scripts/gear_coin_trade.js`：服务端权威余额与交易处理。客户端只提交商品 ID 和数量；价格、库存扣除和结算均由服务端核验。
- `source/kubejs/config/gear_coin_trade.json`：分类、展示名、物品 ID、交易方向和单价。后续调整商品优先改此文件。
- `source/kubejs/assets/kubejs/textures/item/gear_coin.png`：透明背景齿轮币图案。它目前只是贴图，不是玩家可持有物品。

## 虚拟钱包

- 钱包键：`cszwGearCoins`。
- 存储位置：每个玩家自己的 KubeJS `persistentData`，即玩家实体的持久化数据；不是服务器全局变量、记分板或物品。
- 新玩家默认余额为 `0`；重登后余额随玩家数据保存。不同 UUID 的玩家各自读写自己的值，不会共享。
- 目前不提供玩家间转账，也没有铸造/合成齿轮币的配方。

## 商品与单价

金额均为**每件**单价；总额按 `单价 × 数量` 计算。

| 方向 | 商品 | Minecraft 物品 ID | 单价 |
|---|---|---|---:|
| 商店出售给玩家 | 粗铁矿 | `minecraft:raw_iron` | 10 |
| 商店出售给玩家 | 粗铜 | `minecraft:raw_copper` | 8 |
| 商店出售给玩家 | 粗金 | `minecraft:raw_gold` | 12 |
| 商店出售给玩家 | 钻石 | `minecraft:diamond` | 32 |
| 商店向玩家收购 | 铁锭 | `minecraft:iron_ingot` | 8 |
| 商店向玩家收购 | 金锭 | `minecraft:gold_ingot` | 12 |
| 商店向玩家收购 | 钻石 | `minecraft:diamond` | 32 |

## 交易流程与校验

1. V 打开商店；Esc 在商品详情中返回商店，再按 Esc 退出商店。V 只负责打开。
2. 选商品后可输入 `1–999` 的整数数量。购买页显示单价和总额；余额不足时显示“齿轮币不够”。
3. 服务端再次验证商品、方向、数量、余额或玩家物品数，不能依赖客户端传来的价格。
4. 购买：扣除玩家钱包余额，把物品按最多 64 个一组生成在玩家脚下，供玩家拾取。
5. 出售：从玩家主背包/快捷栏中移除对应物品，再把收益计入同一玩家的钱包；库存不足时拒绝交易。
6. 收到服务端结果后界面更新余额。商品图片使用对应物品图标；分类和商品名称来自 JSON 配置，不烘焙在 UI 贴图中。

## 测试步骤

需要启用作弊或使用 OP 账号。一个简易端到端测试：

1. `/give @s minecraft:iron_ingot 1`
2. 按 V，选择“商店收购”→“铁锭”，数量填 `1` 并确认；余额应增加 8，铁锭从背包移除。
3. 选择“商店出售”→“粗铜”，数量填 `1` 并确认；余额应减少 8，粗铜掉在脚下。
4. 再开商店检查余额；另一个玩家的余额应独立。

## 改商品的方法

编辑 `source/kubejs/config/gear_coin_trade.json` 中的 `categories[].name` 和 `categories[].products[]`。每个商品包含 `id`、`name`、`item`、`mode`（`buy`：玩家购买；`sell`：玩家出售给商店）和正整数 `price`。改动后重新加载对应 KubeJS 脚本或重启客户端/服务器；请保持商品 ID 唯一。
