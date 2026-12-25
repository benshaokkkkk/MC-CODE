package top.webtools.cszw.compat.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Coerce;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import java.lang.reflect.Method;
import java.util.concurrent.ThreadLocalRandom;

/** Randomly selects one pack screenshot for each Minecraft world-load screen. */
@Pseudo
@Mixin(targets = "net.minecraft.client.gui.screens.LevelLoadingScreen", remap = false)
public abstract class LoadingScreenBackgroundMixin {
    @Shadow public int width;
    @Shadow public int height;

    @Unique
    private Object cszw$selectedBackground;
    @Unique
    private Method cszw$blitMethod;
    @Unique
    private boolean cszw$backgroundInitialized;
    @Unique
    private boolean cszw$loggedRenderFailure;

    @Inject(method = "render", at = @At("HEAD"), remap = false, require = 0)
    private void cszw$drawLoadingBackground(@Coerce Object graphics, int mouseX, int mouseY,
                                             float partialTick, CallbackInfo ci) {
        if (!this.cszw$backgroundInitialized) {
            this.cszw$backgroundInitialized = true;
            this.cszw$selectedBackground = cszw$loadTexture(
                    ThreadLocalRandom.current().nextBoolean() ? "loading_forest.png" : "loading_workshop.png");
            this.cszw$blitMethod = cszw$findBlitMethod();
        }
        if (this.cszw$selectedBackground == null || this.cszw$blitMethod == null) return;
        try {
            this.cszw$blitMethod.invoke(graphics, this.cszw$selectedBackground, 0, 0, 0.0F, 0.0F,
                    this.width, this.height, 1920, 1080);
        } catch (ReflectiveOperationException | RuntimeException exception) {
            if (!this.cszw$loggedRenderFailure) {
                this.cszw$loggedRenderFailure = true;
                System.err.println("[cszw_compat] Could not draw the custom world-loading background: " + exception);
            }
        }
    }

    @Unique
    private static Object cszw$loadTexture(String fileName) {
        try {
            Class<?> resourceLocation = Class.forName("net.minecraft.resources.ResourceLocation");
            return resourceLocation.getMethod("fromNamespaceAndPath", String.class, String.class)
                    .invoke(null, "cszw_compat", "textures/gui/" + fileName);
        } catch (ReflectiveOperationException | RuntimeException exception) {
            System.err.println("[cszw_compat] Could not resolve loading-screen texture " + fileName + ": " + exception);
            return null;
        }
    }

    @Unique
    private static Method cszw$findBlitMethod() {
        try {
            Class<?> guiGraphics = Class.forName("net.minecraft.client.gui.GuiGraphics");
            Class<?> resourceLocation = Class.forName("net.minecraft.resources.ResourceLocation");
            return guiGraphics.getMethod("blit", resourceLocation, int.class, int.class, float.class, float.class,
                    int.class, int.class, int.class, int.class);
        } catch (ReflectiveOperationException | RuntimeException exception) {
            System.err.println("[cszw_compat] Could not resolve GuiGraphics.blit for loading-screen background: " + exception);
            return null;
        }
    }
}
