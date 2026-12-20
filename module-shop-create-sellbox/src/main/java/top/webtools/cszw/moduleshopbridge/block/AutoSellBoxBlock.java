package top.webtools.cszw.moduleshopbridge.block;

import com.mojang.serialization.MapCodec;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Containers;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.SimpleMenuProvider;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.ChestMenu;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.neoforged.neoforge.common.util.ItemInteractionResult;
import org.jetbrains.annotations.Nullable;
import top.webtools.cszw.moduleshopbridge.registry.ModContent;

public final class AutoSellBoxBlock extends BaseEntityBlock {
    public static final MapCodec<AutoSellBoxBlock> CODEC = simpleCodec(AutoSellBoxBlock::new);

    public AutoSellBoxBlock(Properties properties) {
        super(properties);
    }

    @Override
    protected MapCodec<? extends BaseEntityBlock> codec() {
        return CODEC;
    }

    @Nullable
    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        return new AutoSellBoxBlockEntity(pos, state);
    }

    @Override
    protected RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    @Override
    protected InteractionResult useWithoutItem(BlockState state, Level level, BlockPos pos, Player player) {
        if (level.isClientSide) return InteractionResult.SUCCESS;
        return openBox(level, pos, player) ? InteractionResult.CONSUME : InteractionResult.FAIL;
    }

    @Override
    protected ItemInteractionResult useItemOn(ItemStack stack, BlockState state, Level level, BlockPos pos,
                                               Player player, net.minecraft.world.InteractionHand hand, BlockHitResult hit) {
        if (level.isClientSide) return ItemInteractionResult.SUCCESS;
        return openBox(level, pos, player) ? ItemInteractionResult.CONSUME : ItemInteractionResult.FAIL;
    }

    private boolean openBox(Level level, BlockPos pos, Player player) {
        if (!(level.getBlockEntity(pos) instanceof AutoSellBoxBlockEntity box) || !(player instanceof ServerPlayer serverPlayer)) return false;
        if (box.getOwner() == null) {
            box.setOwner(player.getUUID(), player.getName().getString());
        } else if (!box.getOwner().equals(player.getUUID()) && !player.hasPermissions(2)) {
            player.displayClientMessage(Component.translatable("message.cszw_module_shop_bridge.not_owner", box.getOwnerName()), true);
            return false;
        }
        serverPlayer.openMenu(new SimpleMenuProvider(
                (id, inventory, openedBy) -> ChestMenu.threeRows(id, inventory, box),
                Component.translatable("block.cszw_module_shop_bridge.auto_sell_box")
        ), pos);
        return true;
    }

    @Override
    public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state, BlockEntityType<T> type) {
        return level.isClientSide ? null : createTickerHelper(type, ModContent.AUTO_SELL_BOX_ENTITY.get(), AutoSellBoxBlockEntity::serverTick);
    }

    @Override
    protected void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean movedByPiston) {
        if (!state.is(newState.getBlock())) {
            BlockEntity blockEntity = level.getBlockEntity(pos);
            if (blockEntity instanceof AutoSellBoxBlockEntity box) {
                Containers.dropContents(level, pos, box);
            }
            super.onRemove(state, level, pos, newState, movedByPiston);
        }
    }
}
