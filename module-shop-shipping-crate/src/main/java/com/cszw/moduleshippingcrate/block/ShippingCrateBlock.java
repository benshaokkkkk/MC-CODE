package com.cszw.moduleshippingcrate.block;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.SimpleMenuProvider;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.ChestMenu;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.ItemInteractionResult;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import org.jetbrains.annotations.Nullable;
import com.cszw.moduleshippingcrate.registry.ModContent;

public final class ShippingCrateBlock extends BaseEntityBlock {
    public static final MapCodec<ShippingCrateBlock> CODEC = simpleCodec(ShippingCrateBlock::new);

    public ShippingCrateBlock(Properties properties) { super(properties); }

    @Override protected MapCodec<? extends BaseEntityBlock> codec() { return CODEC; }

    @Nullable
    @Override public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new ShippingCrateBlockEntity(pos, state);
    }

    @Override protected RenderShape getRenderShape(BlockState state) { return RenderShape.MODEL; }

    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state,
                            @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (!level.isClientSide && placer instanceof Player player) {
            ShippingCrateBlockEntity.onPlaced(level, pos, player);
        }
    }

    @Override
    protected ItemInteractionResult useItemOn(ItemStack stack, BlockState state, Level level, BlockPos pos,
                                               Player player, net.minecraft.world.InteractionHand hand,
                                               BlockHitResult hit) {
        if (level.isClientSide) return ItemInteractionResult.SUCCESS;
        return openCrate(level, pos, player) ? ItemInteractionResult.CONSUME : ItemInteractionResult.FAIL;
    }

    private boolean openCrate(Level level, BlockPos pos, Player player) {
        if (!(level.getBlockEntity(pos) instanceof ShippingCrateBlockEntity crate)
                || !(player instanceof ServerPlayer serverPlayer)) return false;
        if (crate.getOwner() == null) {
            crate.claim(player);
        } else if (!crate.canUse(player)) {
            player.displayClientMessage(Component.translatable(
                    "message.module_shop_shipping_crate.not_owner", crate.getOwnerName()), true);
            return false;
        }
        int slots = crate.shippingSlots();
        if (slots <= 0) return false;
        var container = crate.createMenuContainer();
        var provider = new SimpleMenuProvider((id, inventory, openedBy) -> {
            int rows = Math.max(1, Math.min(6, (slots + 8) / 9));
            MenuType<?> menuType = switch (rows) {
                case 1 -> MenuType.GENERIC_9x1;
                case 2 -> MenuType.GENERIC_9x2;
                case 3 -> MenuType.GENERIC_9x3;
                case 4 -> MenuType.GENERIC_9x4;
                case 5 -> MenuType.GENERIC_9x5;
                default -> MenuType.GENERIC_9x6;
            };
            return new ChestMenu(menuType, id, inventory, container, rows);
        }, Component.translatable("gui.module_shop_shipping_crate.shipping_crate.title",
                crate.getOwnerName()));
        serverPlayer.openMenu(provider, pos);
        return true;
    }

    @Override
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean movedByPiston) {
        if (!state.is(newState.getBlock())) {
            if (!level.isClientSide && level.getBlockEntity(pos) instanceof ShippingCrateBlockEntity crate) {
                net.minecraft.world.Containers.dropContents(level, pos, crate.createMenuContainer());
            }
            super.onRemove(state, level, pos, newState, movedByPiston);
        }
    }

    @Nullable
    @Override
    public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state,
                                                                   BlockEntityType<T> type) {
        if (level.isClientSide) return null;
        return (tickerLevel, pos, tickerState, blockEntity) -> {
            if (blockEntity instanceof ShippingCrateBlockEntity crate) {
                ShippingCrateBlockEntity.serverTick(tickerLevel, pos, tickerState, crate);
            }
        };
    }
}
