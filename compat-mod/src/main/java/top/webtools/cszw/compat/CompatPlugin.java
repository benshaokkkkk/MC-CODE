package top.webtools.cszw.compat;

import java.util.List;
import java.util.Set;

import org.objectweb.asm.tree.ClassNode;
import org.spongepowered.asm.mixin.extensibility.IMixinConfigPlugin;
import org.spongepowered.asm.mixin.extensibility.IMixinInfo;

/** 决定哪些补丁生效；手机上首次启动时顺便做一次画质调整。 */
public class CompatPlugin implements IMixinConfigPlugin {
    @Override
    public void onLoad(String mixinPackage) {
        try {
            if (Env.ANDROID && Env.Settings.flag("mobileTuning", true)) MobileTuning.applyOnce();
        } catch (Throwable t) {
            Env.LOG.warn("[兼容补丁] 手机画质调整失败（不影响游戏）", t);
        }
    }

    @Override
    public String getRefMapperConfig() {
        return null;
    }

    @Override
    public boolean shouldApplyMixin(String targetClassName, String mixinClassName) {
        if (mixinClassName.endsWith(".ReflexSchedulerMixin")) {
            return Env.Settings.flag("reflexGuard", true) && present("reflex", "io/tythee/ReflexScheduler.class");
        }
        if (mixinClassName.endsWith(".IMManagerMixin") || mixinClassName.endsWith(".LinuxKeyMonitorMixin")) {
            return Env.ANDROID && present("imblocker", "io/github/reserveword/imblocker/common/IMManager.class");
        }
        return true;
    }

    private static boolean present(String modId, String classFile) {
        try {
            return net.neoforged.fml.loading.FMLLoader.getLoadingModList().getModFileById(modId) != null;
        } catch (Throwable t) {
            return CompatPlugin.class.getClassLoader().getResource(classFile) != null;
        }
    }

    @Override
    public void acceptTargets(Set<String> myTargets, Set<String> otherTargets) {}

    @Override
    public List<String> getMixins() {
        return null;
    }

    @Override
    public void preApply(String targetClassName, ClassNode targetClass, String mixinClassName, IMixinInfo mixinInfo) {}

    @Override
    public void postApply(String targetClassName, ClassNode targetClass, String mixinClassName, IMixinInfo mixinInfo) {}
}
