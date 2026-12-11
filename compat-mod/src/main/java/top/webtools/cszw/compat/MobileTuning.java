package top.webtools.cszw.compat;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 第一次在手机上启动时：关闭光影、调低渲染距离等。只执行一次，之后玩家自己改的设置不会被覆盖。 */
public final class MobileTuning {
    private MobileTuning() {}

    public static void applyOnce() throws Exception {
        Path game = Env.Paths.game();
        Path marker = game.resolve("config").resolve("cszw_compat").resolve("mobile_tuned.txt");
        if (Files.exists(marker)) return;

        List<String> done = new ArrayList<>();
        Path iris = game.resolve("config").resolve("iris.properties");
        if (Files.exists(iris) && setKeys(iris, "=", Map.of("enableShaders", "false"))) done.add("关闭光影");

        Path options = game.resolve("options.txt");
        if (Files.exists(options)) {
            Map<String, String> m = new LinkedHashMap<>();
            m.put("renderDistance", "6");
            m.put("simulationDistance", "5");
            m.put("maxFps", "60");
            m.put("graphicsMode", "0");
            m.put("particles", "1");
            m.put("biomeBlendRadius", "1");
            m.put("entityDistanceScaling", "0.75");
            m.put("mipmapLevels", "2");
            if (setKeys(options, ":", m)) done.add("渲染距离 6、帧率上限 60、流畅画质");
            // 生物动画材质包（Fresh Animations）在手机上很吃性能，先关掉，想要可以在游戏里再打开
            if (setKeys(options, ":", Map.of("resourcePacks", "[\"vanilla\",\"mod_resources\"]"))) done.add("关闭生物动画材质包");
        }

        Files.createDirectories(marker.getParent());
        Files.writeString(marker, String.join("\n",
                "已在手机上做过一次画质调整：" + String.join("，", done),
                "删除本文件后下次启动会重新调整一次。",
                "不想要自动调整：把 config/cszw_compat.properties 里的 mobileTuning 改成 false。",
                ""), StandardCharsets.UTF_8);
        Env.LOG.info("[兼容补丁] 手机首次启动画质调整：{}", done);
    }

    private static boolean setKeys(Path file, String sep, Map<String, String> values) throws Exception {
        List<String> lines = new ArrayList<>(Files.readAllLines(file, StandardCharsets.UTF_8));
        Map<String, String> left = new LinkedHashMap<>(values);
        boolean changed = false;
        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            int idx = line.indexOf(sep);
            if (idx <= 0 || line.startsWith("#")) continue;
            String key = line.substring(0, idx).trim();
            if (left.containsKey(key)) {
                String nv = key + sep + left.remove(key);
                if (!nv.equals(line.trim())) { lines.set(i, nv); changed = true; }
            }
        }
        for (Map.Entry<String, String> e : left.entrySet()) { lines.add(e.getKey() + sep + e.getValue()); changed = true; }
        if (changed) Files.write(file, lines, StandardCharsets.UTF_8);
        return changed;
    }
}
