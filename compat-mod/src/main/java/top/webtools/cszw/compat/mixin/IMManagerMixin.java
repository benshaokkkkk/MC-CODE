package top.webtools.cszw.compat.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

/**
 * 输入法冲突修复（IMBlocker）在手机上会把安卓误认成 Linux 桌面，去找 X11 窗口，点开聊天框时可能闪退。
 * 只在手机上生效：让它改用“空实现”，手机输入法交给启动器自己处理。
 */
@Pseudo
@Mixin(targets = "io.github.reserveword.imblocker.common.IMManager", remap = false)
public abstract class IMManagerMixin {
    @Redirect(method = "<clinit>", at = @At(value = "INVOKE", target = "Lcom/sun/jna/Platform;isLinux()Z", remap = false), require = 0)
    private static boolean cszw$notLinuxOnPhone() {
        return false;
    }
}
