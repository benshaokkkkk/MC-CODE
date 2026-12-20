package com.cszw.moduleshippingcrate.registry;

import com.cszw.moduleshippingcrate.ModuleShopShippingCrate;
import com.cszw.moduleshippingcrate.block.ShippingCrateBlock;
import com.cszw.moduleshippingcrate.block.ShippingCrateBlockEntity;
import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.neoforged.neoforge.registries.DeferredRegister;
import net.neoforged.neoforge.registries.DeferredHolder;

public final class ModContent {
    public static final DeferredRegister<Block> BLOCKS =
            DeferredRegister.create(Registries.BLOCK, ModuleShopShippingCrate.MOD_ID);
    public static final DeferredRegister<Item> ITEMS =
            DeferredRegister.create(Registries.ITEM, ModuleShopShippingCrate.MOD_ID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
            DeferredRegister.create(Registries.BLOCK_ENTITY_TYPE, ModuleShopShippingCrate.MOD_ID);

    public static final DeferredHolder<Block, Block> SHIPPING_CRATE = BLOCKS.register("shipping_crate", () ->
            new ShippingCrateBlock(BlockBehaviour.Properties.of().strength(2.5F).noOcclusion()));
    public static final DeferredHolder<Item, Item> SHIPPING_CRATE_ITEM = ITEMS.register("shipping_crate", () ->
            new BlockItem(SHIPPING_CRATE.get(), new Item.Properties()));
    public static final DeferredHolder<BlockEntityType<?>, BlockEntityType<ShippingCrateBlockEntity>> SHIPPING_CRATE_ENTITY =
            BLOCK_ENTITIES.register("shipping_crate", () -> BlockEntityType.Builder
                    .of(ShippingCrateBlockEntity::new, SHIPPING_CRATE.get()).build(null));

    private ModContent() {}
}
