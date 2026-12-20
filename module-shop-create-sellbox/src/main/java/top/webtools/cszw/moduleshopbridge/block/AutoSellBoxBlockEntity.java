package top.webtools.cszw.moduleshopbridge.block;

import cn.autoforged.module_shop.api.ApiResult;
import cn.autoforged.module_shop.api.ModuleShopApi;
import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.world.Container;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.neoforged.neoforge.items.IItemHandler;
import net.neoforged.neoforge.items.ItemStackHandler;
import org.jetbrains.annotations.Nullable;
import top.webtools.cszw.moduleshopbridge.config.SellBoxPrices;
import top.webtools.cszw.moduleshopbridge.registry.ModContent;

import java.util.UUID;

public final class AutoSellBoxBlockEntity extends BlockEntity implements Container {
    private static final int SLOT_COUNT = 27;
    private static final long SALE_INTERVAL_TICKS = 20L;
    private final ItemStackHandler inventory = new ItemStackHandler(SLOT_COUNT) {
        @Override
        protected void onContentsChanged(int slot) {
            setChanged();
        }
    };
    private final IItemHandler automationHandler = new InputOnlyHandler(inventory);
    @Nullable private UUID owner;
    private String ownerName = "";

    public AutoSellBoxBlockEntity(BlockPos pos, BlockState state) {
        super(ModContent.AUTO_SELL_BOX_ENTITY.get(), pos, state);
    }

    public static void serverTick(Level level, BlockPos pos, BlockState state, AutoSellBoxBlockEntity box) {
        if (level.isClientSide || level.getGameTime() % SALE_INTERVAL_TICKS != 0 || box.owner == null) return;
        box.sellPricedItems();
    }

    private void sellPricedItems() {
        if (level == null || level.isClientSide || owner == null) return;
        for (int slot = 0; slot < inventory.getSlots(); slot++) {
            ItemStack stack = inventory.getStackInSlot(slot);
            if (stack.isEmpty()) continue;
            var itemId = BuiltInRegistries.ITEM.getKey(stack.getItem());
            long unitPrice = SellBoxPrices.get(itemId);
            if (unitPrice <= 0) continue;
            long amount;
            try {
                amount = Math.multiplyExact(unitPrice, stack.getCount());
            } catch (ArithmeticException overflow) {
                continue;
            }
            try {
                ApiResult<Long> result = ModuleShopApi.economy().add(owner, amount,
                        "Create 自动收购箱出售 " + itemId);
                if (result != null && result.isOk()) {
                    inventory.setStackInSlot(slot, ItemStack.EMPTY);
                    setChanged();
                }
            } catch (Throwable error) {
                System.err.println("[Module-Shop 自动收购箱] 结算失败，物品保留在箱内：" + error);
                return;
            }
        }
    }

    public IItemHandler getAutomationHandler() {
        return automationHandler;
    }

    @Nullable
    public UUID getOwner() {
        return owner;
    }

    public String getOwnerName() {
        return ownerName == null || ownerName.isBlank() ? "unknown" : ownerName;
    }

    public void setOwner(UUID owner, String ownerName) {
        if (this.owner != null) return;
        this.owner = owner;
        this.ownerName = ownerName;
        setChanged();
    }

    @Override
    protected void saveAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.saveAdditional(tag, registries);
        tag.put("inventory", inventory.serializeNBT(registries));
        if (owner != null) tag.putUUID("owner", owner);
        tag.putString("owner_name", ownerName == null ? "" : ownerName);
    }

    @Override
    protected void loadAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.loadAdditional(tag, registries);
        if (tag.contains("inventory")) inventory.deserializeNBT(registries, tag.getCompound("inventory"));
        owner = tag.hasUUID("owner") ? tag.getUUID("owner") : null;
        ownerName = tag.getString("owner_name");
    }

    @Override public int getContainerSize() { return SLOT_COUNT; }
    @Override public boolean isEmpty() {
        for (int i = 0; i < SLOT_COUNT; i++) if (!inventory.getStackInSlot(i).isEmpty()) return false;
        return true;
    }
    @Override public ItemStack getItem(int slot) { return inventory.getStackInSlot(slot); }
    @Override public ItemStack removeItem(int slot, int amount) { return inventory.extractItem(slot, amount, false); }
    @Override public ItemStack removeItemNoUpdate(int slot) {
        ItemStack stack = inventory.getStackInSlot(slot);
        if (stack.isEmpty()) return ItemStack.EMPTY;
        return inventory.extractItem(slot, stack.getCount(), false);
    }
    @Override public void setItem(int slot, ItemStack stack) { inventory.setStackInSlot(slot, stack); }
    @Override public int getMaxStackSize() { return 64; }
    @Override public void setChanged() { super.setChanged(); }
    @Override public boolean stillValid(Player player) { return Container.stillValidBlockEntity(this, player); }
    @Override public void clearContent() {
        for (int i = 0; i < SLOT_COUNT; i++) inventory.setStackInSlot(i, ItemStack.EMPTY);
    }

    private static final class InputOnlyHandler implements IItemHandler {
        private final IItemHandler delegate;
        private InputOnlyHandler(IItemHandler delegate) { this.delegate = delegate; }
        @Override public int getSlots() { return delegate.getSlots(); }
        @Override public ItemStack getStackInSlot(int slot) { return delegate.getStackInSlot(slot); }
        @Override public ItemStack insertItem(int slot, ItemStack stack, boolean simulate) { return delegate.insertItem(slot, stack, simulate); }
        @Override public ItemStack extractItem(int slot, int amount, boolean simulate) { return ItemStack.EMPTY; }
        @Override public int getSlotLimit(int slot) { return delegate.getSlotLimit(slot); }
        @Override public boolean isItemValid(int slot, ItemStack stack) { return delegate.isItemValid(slot, stack); }
    }
}
