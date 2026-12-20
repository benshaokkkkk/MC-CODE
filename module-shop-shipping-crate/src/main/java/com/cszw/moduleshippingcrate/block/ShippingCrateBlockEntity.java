package com.cszw.moduleshippingcrate.block;

import cn.autoforged.module_shop.Config;
import cn.autoforged.module_shop.data.PlayerAccount;
import cn.autoforged.module_shop.data.ShippingBin;
import cn.autoforged.module_shop.data.ShopSavedData;
import cn.autoforged.module_shop.menu.ShippingBinMenu;
import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.server.level.ServerPlayer;
import net.neoforged.neoforge.items.IItemHandler;
import net.minecraft.world.Container;
import net.minecraft.world.ContainerHelper;
import org.jetbrains.annotations.Nullable;

import java.util.List;
import java.util.UUID;

/** A physical access point to the owner's real Module-Shop ShippingBin. */
public final class ShippingCrateBlockEntity extends BlockEntity {
    @Nullable private UUID owner;
    private String ownerName = "";
    private final IItemHandler automationHandler = new ShippingInputHandler(this);

    public ShippingCrateBlockEntity(BlockPos pos, BlockState state) {
        super(com.cszw.moduleshippingcrate.registry.ModContent.SHIPPING_CRATE_ENTITY.get(), pos, state);
    }

    public static void onPlaced(Level level, BlockPos pos, Player player) {
        if (level.getBlockEntity(pos) instanceof ShippingCrateBlockEntity crate) {
            crate.claim(player);
        }
    }

    public void claim(Player player) {
        if (owner != null) return;
        owner = player.getUUID();
        ownerName = player.getName().getString();
        setChanged();
    }

    @Nullable public UUID getOwner() { return owner; }

    public String getOwnerName() {
        return ownerName == null || ownerName.isBlank() ? "unknown" : ownerName;
    }

    public boolean canUse(Player player) {
        return owner != null && owner.equals(player.getUUID());
    }

    @Nullable
    private PlayerAccount account() {
        if (level == null || level.isClientSide || owner == null || level.getServer() == null) return null;
        return ShopSavedData.get(level.getServer()).account(owner);
    }

    @Nullable
    private ShippingBin shippingBin() {
        PlayerAccount account = account();
        if (account == null) return null;
        ShippingBin bin = account.shipping;
        bin.resize(Config.shippingSlotsFor(bin.level));
        return bin;
    }

    /** The slot count is always derived from the owner's Module-Shop upgrade/config. */
    public int shippingSlots() {
        ShippingBin bin = shippingBin();
        return bin == null ? 0 : Config.shippingSlotsFor(bin.level);
    }

    public String shippingLevelLabel() {
        ShippingBin bin = shippingBin();
        return bin == null ? "Lv.1" : "Lv." + bin.level;
    }

    public IItemHandler getAutomationHandler() {
        return owner == null ? null : automationHandler;
    }

    private boolean coreShippingMenuOpen() {
        if (level == null || level.getServer() == null || owner == null) return false;
        ServerPlayer player = level.getServer().getPlayerList().getPlayer(owner);
        return player != null && player.containerMenu instanceof ShippingBinMenu;
    }

    private void markShopDataDirty() {
        if (level != null && level.getServer() != null) {
            ShopSavedData.get(level.getServer()).setDirty();
        }
        setChanged();
    }

    @Override
    protected void saveAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.saveAdditional(tag, registries);
        if (owner != null) tag.putUUID("owner", owner);
        tag.putString("owner_name", ownerName == null ? "" : ownerName);
    }

    @Override
    protected void loadAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.loadAdditional(tag, registries);
        owner = tag.hasUUID("owner") ? tag.getUUID("owner") : null;
        ownerName = tag.getString("owner_name");
    }

    /** A menu container that edits the same serialized slots used by Module-Shop settlement. */
    public Container createMenuContainer() {
        return new SharedShippingContainer(this, shippingSlots());
    }

    private static final class SharedShippingContainer implements Container {
        private final ShippingCrateBlockEntity crate;
        private final int slotCount;

        private SharedShippingContainer(ShippingCrateBlockEntity crate, int slotCount) {
            this.crate = crate;
            this.slotCount = slotCount;
        }

        private List<ItemStack> slots() {
            ShippingBin bin = crate.shippingBin();
            return bin == null ? List.of() : bin.slots;
        }

        @Override public int getContainerSize() { return slotCount; }

        @Override public boolean isEmpty() {
            List<ItemStack> slots = slots();
            for (int i = 0; i < Math.min(slotCount, slots.size()); i++) {
                if (!slots.get(i).isEmpty()) return false;
            }
            return true;
        }

        @Override public ItemStack getItem(int slot) {
            List<ItemStack> slots = slots();
            return slot >= 0 && slot < slotCount && slot < slots.size()
                    ? slots.get(slot) : ItemStack.EMPTY;
        }

        @Override public ItemStack removeItem(int slot, int amount) {
            List<ItemStack> slots = slots();
            if (slot < 0 || slot >= slotCount || slot >= slots.size()) return ItemStack.EMPTY;
            ItemStack removed = ContainerHelper.removeItem(slots, slot, amount);
            if (!removed.isEmpty()) crate.markShopDataDirty();
            return removed;
        }

        @Override public ItemStack removeItemNoUpdate(int slot) {
            List<ItemStack> slots = slots();
            if (slot < 0 || slot >= slotCount || slot >= slots.size()) return ItemStack.EMPTY;
            ItemStack stack = slots.get(slot);
            if (stack.isEmpty()) return ItemStack.EMPTY;
            slots.set(slot, ItemStack.EMPTY);
            crate.markShopDataDirty();
            return stack;
        }

        @Override public void setItem(int slot, ItemStack stack) {
            List<ItemStack> slots = slots();
            if (slot < 0 || slot >= slotCount || slot >= slots.size()) return;
            ItemStack placed = stack.copy();
            if (placed.getCount() > getMaxStackSize()) placed.setCount(getMaxStackSize());
            slots.set(slot, placed);
            crate.markShopDataDirty();
        }

        @Override public void setChanged() { crate.markShopDataDirty(); }
        @Override public boolean stillValid(Player player) {
            return crate.canUse(player) && Container.stillValidBlockEntity(crate, player);
        }
        @Override public int getMaxStackSize() { return 64; }
        @Override public void clearContent() {
            List<ItemStack> slots = slots();
            boolean changed = false;
            for (int i = 0; i < Math.min(slotCount, slots.size()); i++) {
                if (!slots.get(i).isEmpty()) {
                    slots.set(i, ItemStack.EMPTY);
                    changed = true;
                }
            }
            if (changed) crate.markShopDataDirty();
        }
    }

    /** Create-facing input-only capability; any item can be inserted, only Module-Shop rules sell it. */
    private static final class ShippingInputHandler implements IItemHandler {
        private final ShippingCrateBlockEntity crate;
        private ShippingInputHandler(ShippingCrateBlockEntity crate) { this.crate = crate; }

        private List<ItemStack> slots() {
            ShippingBin bin = crate.shippingBin();
            return bin == null ? List.of() : bin.slots;
        }

        @Override public int getSlots() { return crate.shippingSlots(); }

        @Override public ItemStack getStackInSlot(int slot) {
            List<ItemStack> slots = slots();
            return slot >= 0 && slot < getSlots() && slot < slots.size()
                    ? slots.get(slot).copy() : ItemStack.EMPTY;
        }

        @Override public ItemStack insertItem(int slot, ItemStack stack, boolean simulate) {
            if (stack.isEmpty() || crate.coreShippingMenuOpen()) return stack;
            List<ItemStack> slots = slots();
            if (slot < 0 || slot >= getSlots() || slot >= slots.size()) return stack;
            ItemStack inSlot = slots.get(slot);
            if (!inSlot.isEmpty() && !ItemStack.isSameItemSameComponents(inSlot, stack)) return stack;
            int max = Math.min(getSlotLimit(slot), stack.getMaxStackSize());
            int room = inSlot.isEmpty() ? max : max - inSlot.getCount();
            if (room <= 0) return stack;
            int moved = Math.min(room, stack.getCount());
            if (!simulate) {
                if (inSlot.isEmpty()) {
                    slots.set(slot, stack.copyWithCount(moved));
                } else {
                    inSlot.grow(moved);
                }
                crate.markShopDataDirty();
            }
            return stack.getCount() == moved ? ItemStack.EMPTY : stack.copyWithCount(stack.getCount() - moved);
        }

        @Override public ItemStack extractItem(int slot, int amount, boolean simulate) { return ItemStack.EMPTY; }
        @Override public int getSlotLimit(int slot) { return 64; }
        @Override public boolean isItemValid(int slot, ItemStack stack) { return true; }
    }
}
