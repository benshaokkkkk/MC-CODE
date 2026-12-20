package top.webtools.cszw.moduleshopbridge;

import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.CreativeModeTabs;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.javafmlmod.FMLJavaModLoadingContext;
import net.neoforged.neoforge.capabilities.RegisterCapabilitiesEvent;
import net.neoforged.neoforge.capabilities.Capabilities;
import net.neoforged.neoforge.event.BuildCreativeModeTabContentsEvent;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.registries.DeferredRegister;
import top.webtools.cszw.moduleshopbridge.config.SellBoxPrices;
import top.webtools.cszw.moduleshopbridge.registry.ModContent;

@Mod(ModuleShopCreateSellBox.MOD_ID)
public final class ModuleShopCreateSellBox {
    public static final String MOD_ID = "cszw_module_shop_bridge";

    public ModuleShopCreateSellBox() {
        IEventBus modBus = FMLJavaModLoadingContext.get().getModEventBus();
        ModContent.BLOCKS.register(modBus);
        ModContent.ITEMS.register(modBus);
        ModContent.BLOCK_ENTITIES.register(modBus);
        modBus.addListener(this::registerCapabilities);
        modBus.addListener(this::addCreativeItems);
        SellBoxPrices.load();
    }

    private void registerCapabilities(RegisterCapabilitiesEvent event) {
        event.registerBlockEntity(
                Capabilities.ItemHandler.BLOCK,
                ModContent.AUTO_SELL_BOX_ENTITY.get(),
                (entity, side) -> entity.getAutomationHandler()
        );
    }

    private void addCreativeItems(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FUNCTIONAL_BLOCKS) {
            event.accept(ModContent.AUTO_SELL_BOX_ITEM.get());
        }
    }
}
