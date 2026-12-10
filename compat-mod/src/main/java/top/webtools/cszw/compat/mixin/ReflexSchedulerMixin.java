package top.webtools.cszw.compat.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import top.webtools.cszw.compat.ReflexGuard;

/** 给 Reflex 的每个帧回调套一层保护：不支持就跳过，出错就停用，不让游戏崩。 */
@Pseudo
@Mixin(targets = "io.tythee.ReflexScheduler", remap = false)
public abstract class ReflexSchedulerMixin {
    @WrapMethod(method = "sleep", require = 0)
    private long cszw$sleep(Operation<Long> op) {
        if (!ReflexGuard.usable()) return 0L;
        try { return op.call(); } catch (Throwable t) { ReflexGuard.fail("sleep", t); return 0L; }
    }

    @WrapMethod(method = "checkCompletedQueries", require = 0)
    private void cszw$check(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("checkCompletedQueries", t); }
    }

    @WrapMethod(method = "startFrame", require = 0)
    private void cszw$startFrame(long a, long b, Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(a, b); } catch (Throwable t) { ReflexGuard.fail("startFrame", t); }
    }

    @WrapMethod(method = "afterInputPoll", require = 0)
    private void cszw$afterInputPoll(long a, Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(a); } catch (Throwable t) { ReflexGuard.fail("afterInputPoll", t); }
    }

    @WrapMethod(method = "beforeSimulation", require = 0)
    private void cszw$beforeSimulation(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("beforeSimulation", t); }
    }

    @WrapMethod(method = "afterSimulation", require = 0)
    private void cszw$afterSimulation(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("afterSimulation", t); }
    }

    @WrapMethod(method = "beforeRenderSubmit", require = 0)
    private void cszw$beforeRenderSubmit(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("beforeRenderSubmit", t); }
    }

    @WrapMethod(method = "afterRenderSubmit", require = 0)
    private void cszw$afterRenderSubmit(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("afterRenderSubmit", t); }
    }

    @WrapMethod(method = "beforePresent", require = 0)
    private void cszw$beforePresent(Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(); } catch (Throwable t) { ReflexGuard.fail("beforePresent", t); }
    }

    @WrapMethod(method = "endFrame", require = 0)
    private void cszw$endFrame(long a, Operation<Void> op) {
        if (!ReflexGuard.usable()) return;
        try { op.call(a); } catch (Throwable t) { ReflexGuard.fail("endFrame", t); }
    }
}
