package top.webtools.cszw.moduleshopbridge.registry;

import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.neoforged.neoforge.registries.DeferredRegister;
import net.neoforged.neoforge.registries.RegistryObject;
import top.webtools.cszw.moduleshopbridge.ModuleShopCreateSellBox;
import top.webtools.cszw.moduleshopbridge.block.AutoSellBoxBlock;
import top.webtools.cszw.moduleshopbridge.block.AutoSellBoxBlockEntity;

public final class ModContent {
    public static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(Registries.BLOCK, ModuleShopCreateSellBox.MOD_ID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(Registries.ITEM, ModuleShopCreateSellBox.MOD_ID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(Registries.BLOCK_ENTITY_TYPE, ModuleShopCreateSellBox.MOD_ID);

    public static final RegistryObject<Block> AUTO_SELL_BOX = BLOCKS.register("auto_sell_box", () ->
            new AutoSellBoxBlock(BlockBehaviour.Properties.of().strength(2.5F).sound(SoundType.WOOD)));
    public static final RegistryObject<Item> AUTO_SELL_BOX_ITEM = ITEMS.register("auto_sell_box", () ->
            new BlockItem(AUTO_SELL_BOX.get(), new Item.Properties()));
    public static final RegistryObject<BlockEntityType<AutoSellBoxBlockEntity>> AUTO_SELL_BOX_ENTITY = BLOCK_ENTITIES.register("auto_sell_box",
            () -> BlockEntityType.Builder.of(AutoSellBoxBlockEntity::new, AUTO_SELL_BOX.get()).build(null));

    private ModContent() {}
}
