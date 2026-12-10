package top.webtools.cszw.compat;

import java.util.Locale;

import org.lwjgl.opengl.GL;
import org.lwjgl.opengl.GL11;
import org.lwjgl.opengl.GLCapabilities;

/**
 * Reflex AntiLag 需要 OpenGL 的 GPU 计时查询（glQueryCounter / GL_TIMESTAMP）。
 * 手机转译层（MobileGlues、GL4ES 等）没有这个函数，直接调用会让游戏闪退。
 * 这里在第一次用到时检查一次，不支持就让 Reflex 整体安静地停用。
 */
public final class ReflexGuard {
    private static final String[] LAYERS = {"mobileglues", "gl4es", "ltw", "holy", "krypton", "angle ("};
    private static volatile int state; // 0=未检查 1=可用 -1=停用

    private ReflexGuard() {}

    public static boolean usable() {
        int s = state;
        if (s == 0) {
            synchronized (ReflexGuard.class) {
                if (state == 0) state = probe() ? 1 : -1;
                s = state;
            }
        }
        return s == 1;
    }

    public static void fail(String where, Throwable t) {
        if (state != -1) {
            state = -1;
            Env.LOG.warn("[兼容补丁] Reflex 在 {} 出错，已自动停用，游戏照常运行", where, t);
        }
    }

    private static boolean probe() {
        try {
            if (Env.ANDROID) {
                Env.LOG.info("[兼容补丁] 手机环境，Reflex 已停用（手机渲染器不支持 GPU 计时查询）");
                return false;
            }
            GLCapabilities c = GL.getCapabilities();
            if (c.glQueryCounter == 0L || c.glGetQueryObjecti64v == 0L || c.glGetInteger64v == 0L
                    || c.glGenQueries == 0L || c.glDeleteQueries == 0L || c.glGetQueryiv == 0L) {
                Env.LOG.info("[兼容补丁] 显卡驱动缺少 GPU 计时查询，Reflex 已停用");
                return false;
            }
            String r = String.valueOf(GL11.glGetString(GL11.GL_RENDERER)).toLowerCase(Locale.ROOT);
            String v = String.valueOf(GL11.glGetString(GL11.GL_VERSION)).toLowerCase(Locale.ROOT);
            for (String k : LAYERS) {
                if (r.contains(k) || v.contains(k)) {
                    Env.LOG.info("[兼容补丁] 检测到 OpenGL 转译层（{}），Reflex 已停用", r);
                    return false;
                }
            }
            Env.LOG.info("[兼容补丁] Reflex 自检通过（{}）", r);
            return true;
        } catch (Throwable t) {
            Env.LOG.warn("[兼容补丁] Reflex 自检失败，已停用", t);
            return false;
        }
    }
}
