package top.webtools.cszw.compat;

import net.neoforged.fml.common.Mod;

@Mod("cszw_compat")
public final class CszwCompat {
    public CszwCompat() {
        Env.LOG.info("[兼容补丁] 已加载（{}）", Env.ANDROID ? "手机模式" : "电脑模式");
    }
}
