package top.webtools.cszw.compat.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/** IMBlocker 的 Linux 键盘补丁在手机软键盘上可能吞掉退格 / 回车，手机上让所有按键直接放行。 */
@Pseudo
@Mixin(targets = "io.github.reserveword.imblocker.common.LinuxKeyCallbackMonitor", remap = false)
public abstract class LinuxKeyMonitorMixin {
    @Inject(method = "evaluateKey(III)Z", at = @At("HEAD"), cancellable = true, require = 0, remap = false)
    private static void cszw$passAll(int key, int action, int modifiers, CallbackInfoReturnable<Boolean> cir) {
        cir.setReturnValue(true);
    }
}
