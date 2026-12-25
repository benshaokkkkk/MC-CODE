# 重生之搞机之王 · 兼容补丁（cszw_compat）

整合包自带的小模组，源码就在这里，打包时放进 `overrides/mods`。

做四件事：

1. **Reflex AntiLag 保护**：Reflex 每帧都要用 OpenGL 的 GPU 计时查询（`glQueryCounter`）。
   手机渲染器（MobileGlues、GL4ES 等）没有这个函数，直接调用会闪退。
   补丁在第一次用到时检查一次：手机、转译层、驱动缺函数时，让 Reflex 整体停用；运行中出任何错也会自动停用。
2. **输入法冲突修复（IMBlocker）手机保护**：IMBlocker 会把安卓误认成 Linux 桌面去找 X11 窗口。
   只在手机上生效，让它改用空实现。电脑上不改任何东西。
3. **手机首次启动画质调整**：第一次在手机上启动时，关闭光影，渲染距离 6，帧率上限 60，流畅画质。只做一次。
4. **世界加载背景**：每次进入或切换存档时，随机显示雪林溪谷或机械工坊截图；NeoForge 最早期启动窗口保留原版。

设置文件 `config/cszw_compat.properties`：

| 项 | 默认 | 说明 |
| --- | --- | --- |
| `forceMobile` | `auto` | `true` 按手机处理，`false` 按电脑处理 |
| `mobileTuning` | `true` | 手机首次启动是否自动调画质 |
| `reflexGuard` | `true` | 是否启用 Reflex 保护 |

编译：`bash compat-mod/build.sh`（需要 JDK 21，可用 `JAVAC=/path/to/javac` 指定），产物写到 `source/bundled/`。
