package top.webtools.cszw.compat;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Properties;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** 运行环境识别：判断是否在安卓手机启动器（FCL / Zalith / Pojav 等）里运行。 */
public final class Env {
    public static final Logger LOG = LoggerFactory.getLogger("cszw_compat");
    public static final boolean ANDROID;
    public static final String WHY;

    static {
        String why = detect();
        // 配置文件可强制开关：config/cszw_compat.properties 里 forceMobile=true / false
        Properties p = Settings.get();
        String force = p.getProperty("forceMobile", "auto").trim().toLowerCase(Locale.ROOT);
        if (force.equals("true")) why = "配置强制";
        else if (force.equals("false")) why = null;
        WHY = why;
        ANDROID = why != null;
        LOG.info("[兼容补丁] 运行环境：{}", ANDROID ? "手机（" + WHY + "）" : "电脑");
    }

    private Env() {}

    private static String detect() {
        for (String k : new String[]{"POJAV_RENDERER", "POJAV_NATIVEDIR", "FCL_NATIVEDIR", "FCL_RENDERER", "ZALITH_RENDERER", "ANDROID_ROOT", "ANDROID_DATA"}) {
            if (System.getenv(k) != null) return "环境变量 " + k;
        }
        if (new File("/system/build.prop").exists()) return "/system/build.prop";
        String s = (System.getProperty("java.vendor", "") + " " + System.getProperty("java.vm.name", "") + " "
                + System.getProperty("java.runtime.name", "") + " " + System.getProperty("os.version", "")).toLowerCase(Locale.ROOT);
        if (s.contains("android") || s.contains("dalvik")) return "系统属性";
        return null;
    }

    /** 读取 config/cszw_compat.properties（不存在就生成一份带说明的默认文件）。 */
    public static final class Settings {
        private static Properties cache;

        public static synchronized Properties get() {
            if (cache != null) return cache;
            Properties p = new Properties();
            try {
                Path f = Paths.config().resolve("cszw_compat.properties");
                if (Files.exists(f)) {
                    try (var r = Files.newBufferedReader(f, java.nio.charset.StandardCharsets.UTF_8)) { p.load(r); }
                } else {
                    Files.createDirectories(f.getParent());
                    Files.writeString(f, String.join("\n",
                            "# 重生之搞机之王 · 兼容补丁 设置",
                            "# forceMobile: auto=自动识别 / true=按手机处理 / false=按电脑处理",
                            "forceMobile=auto",
                            "# mobileTuning: 第一次在手机上启动时，自动关闭光影并调低画质（只执行一次）",
                            "mobileTuning=true",
                            "# reflexGuard: 显卡不支持计时查询时自动停用 Reflex（防止手机闪退）",
                            "reflexGuard=true",
                            ""), java.nio.charset.StandardCharsets.UTF_8);
                }
            } catch (Throwable t) {
                LOG.warn("[兼容补丁] 读取设置失败，使用默认值", t);
            }
            cache = p;
            return p;
        }

        public static boolean flag(String key, boolean def) {
            String v = get().getProperty(key);
            return v == null ? def : Boolean.parseBoolean(v.trim());
        }
    }

    public static final class Paths {
        public static Path game() {
            try {
                return net.neoforged.fml.loading.FMLPaths.GAMEDIR.get();
            } catch (Throwable t) {
                return Path.of("").toAbsolutePath();
            }
        }

        public static Path config() {
            return game().resolve("config");
        }
    }
}
