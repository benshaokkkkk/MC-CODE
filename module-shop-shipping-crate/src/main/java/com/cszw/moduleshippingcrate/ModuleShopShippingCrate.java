package com.cszw.moduleshippingcrate;

import com.cszw.moduleshippingcrate.registry.ModContent;
import com.cszw.moduleshippingcrate.config.ShippingCrateConfig;
import net.minecraft.world.item.CreativeModeTabs;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.capabilities.Capabilities;
import net.neoforged.neoforge.capabilities.RegisterCapabilitiesEvent;
import net.neoforged.neoforge.event.BuildCreativeModeTabContentsEvent;
import net.neoforged.neoforge.event.level.BlockEvent;
import net.neoforged.neoforge.common.NeoForge;

@Mod(ModuleShopShippingCrate.MOD_ID)
public final class ModuleShopShippingCrate {
    public static final String MOD_ID = "module_shop_shipping_crate";

    public ModuleShopShippingCrate(IEventBus modBus, ModContainer modContainer) {
        ShippingCrateConfig.register(modContainer);
        ModContent.BLOCKS.register(modBus);
        ModContent.ITEMS.register(modBus);
        ModContent.BLOCK_ENTITIES.register(modBus);
        modBus.addListener(this::registerCapabilities);
        modBus.addListener(this::addCreativeItems);
        NeoForge.EVENT_BUS.addListener(this::protectOwnedCrate);
    }

    private void registerCapabilities(RegisterCapabilitiesEvent event) {
        event.registerBlockEntity(
                Capabilities.ItemHandler.BLOCK,
                ModContent.SHIPPING_CRATE_ENTITY.get(),
                (entity, side) -> entity.getAutomationHandler()
        );
    }

    private void addCreativeItems(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FUNCTIONAL_BLOCKS) {
            event.accept(ModContent.SHIPPING_CRATE_ITEM.get());
        }
    }

    private void protectOwnedCrate(BlockEvent.BreakEvent event) {
        if (event.getLevel().isClientSide()) return;
        if (event.getLevel().getBlockEntity(event.getPos()) instanceof
                com.cszw.moduleshippingcrate.block.ShippingCrateBlockEntity crate
                && crate.getOwner() != null
                && !crate.getOwner().equals(event.getPlayer().getUUID())) {
            event.setCanceled(true);
            event.getPlayer().displayClientMessage(
                    net.minecraft.network.chat.Component.translatable(
                            "message.module_shop_shipping_crate.not_owner", crate.getOwnerName()), true);
        }
    }
}
