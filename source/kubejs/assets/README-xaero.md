# Xaero 小地图 / 世界地图 中文补全说明

KubeJS 会把 `kubejs/assets/<命名空间>/lang/zh_cn.json` 注入为一个**位于所有模组之上**的资源包，
并与模组自带的 `zh_cn.json` **按 key 合并**（同名 key 覆盖，其他保留）。
所以这里只放模组自带中文里缺少的条目，不必复制整份语言文件。

## 当前文件

| 文件 | 补充条目 | 说明 |
|---|---|---|
| `xaerominimap/lang/zh_cn.json` | 128 | Xaero's Minimap 26.6.0 相对官方 `zh_cn.lang` 缺失的键 |
| `xaerolib/lang/zh_cn.json` | 36 | XaeroLib（主菜单与两图共用）缺失的键 |

- `aeroworldmap` **不需要补**：CFPA 1.21 版世界地图语言文件已是 296/296 全量覆盖。
- 服务端不需要这些文件，但放在 `kubejs/assets/` 里对服务端无副作用（服务端不加载 CLIENT_RESOURCES 包）。

## 来源

| 来源 | 用途 |
|---|---|
| [thexaero/xaero-minimap-translations](https://github.com/thexaero/xaero-minimap-translations) `en_us.lang` / `zh_cn.lang` | 官方基准，用来求出「英文有、中文没有」的键（128 条） |
| [thexaero/xaerolib-translations](https://github.com/thexaero/xaerolib-translations) `en_us.lang` / `zh_cn.lang` | 同上（36 条） |
| [CFPAOrg/Minecraft-Mod-Language-Package](https://github.com/CFPAOrg/Minecraft-Mod-Language-Package) `projects/assets/xaeros-minimap/1.21/xaerominimap/lang/zh_cn.json` | 小地图 128 条中有 83 条直接复用其译文 |
| 人工翻译 | 剩余 45 条小地图 + 36 条 XaeroLib，按现有官方译名统一（路径点 / 子世界 / 配置档 / 指路石 / 洞穴模式 等） |

## 复核方式

1. 启动整合包，把语言设为「简体中文（中国大陆）」。
2. 打开小地图设置（默认 `Y`），应不再出现英文选项。
3. XaeroLib 的部分条目（配置档、服务器强制值、搜索框）出现在设置搜索与配置档菜单中。

## 更新流程（模组升级后）

1. 拉取上面三个仓库最新的 `en_us.lang` / `zh_cn.lang`。
2. 取 `en_us` 中不存在于 `zh_cn` 的键。
3. 优先用 CFPA 对应版本的 `zh_cn.json` 覆盖；剩余条目人工翻译。
4. 只把新增的键合并进现有两个 JSON，保持 key 排序与官方一致。
5. 注意保留 `%1$s` / `%s` / `%d` 占位符，以及 `\n` 转义。
