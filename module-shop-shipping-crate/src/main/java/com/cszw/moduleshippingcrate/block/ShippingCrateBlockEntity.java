package com.cszw.moduleshippingcrate.block;

import cn.autoforged.module_shop.api.ApiResult;
import cn.autoforged.module_shop.api.ModuleShopApi;
import cn.autoforged.module_shop.data.PriceSpec;
import cn.autoforged.module_shop.shop.ShippingRules;
import cn.autoforged.module_shop.shop.currency.CurrencySettlement;
import com.cszw.moduleshippingcrate.config.CrateSavedData;
import com.cszw.moduleshippingcrate.config.ShippingCrateConfig;
import com.cszw.moduleshippingcrate.registry.ModContent;
import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.core.NonNullList;
import net.minecraft.ChatFormatting;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.game.ClientboundSetSubtitleTextPacket;
import net.minecraft.network.protocol.game.ClientboundSetTitleTextPacket;
import net.minecraft.network.protocol.game.ClientboundSetTitlesAnimationPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.ContainerHelper;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.neoforged.neoforge.items.IItemHandler;
import org.jetbrains.annotations.Nullable;

import java.util.UUID;

/** A physical shipping inventory, deliberately independent from the portable Module-Shop bin. */
public final class ShippingCrateBlockEntity extends BlockEntity {
    public static final int SLOT_COUNT = 27;
    private static final long UNPRICED_ITEM_PRICE = 2L;
    private static final long TICKS_PER_DAY = 24_000L;

    @Nullable private UUID owner;
    private String ownerName = "";
    private long lastSettlementDay = Long.MIN_VALUE;
    private final NonNullList<ItemStack> items = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY);
    private final IItemHandler automationHandler = new ShippingInputHandler(this);

    public ShippingCrateBlockEntity(BlockPos pos, BlockState state) {
        super(ModContent.SHIPPING_CRATE_ENTITY.get(), pos, state);
        for (int i = 0; i < SLOT_COUNT; i++) items.add(ItemStack.EMPTY);
    }

    public static void onPlaced(Level level, BlockPos pos, Player player) {
        if (level.getBlockEntity(pos) instanceof ShippingCrateBlockEntity crate) crate.claim(player);
    }

    public void claim(Player player) {
        if (owner != null) return;
        owner = player.getUUID();
        ownerName = player.getName().getString();
        setChanged();
    }

    @Nullable public UUID getOwner() { return owner; }
    public String getOwnerName() { return ownerName == null || ownerName.isBlank() ? "unknown" : ownerName; }
    public boolean canUse(Player player) { return owner != null && owner.equals(player.getUUID()); }
    public int shippingSlots() { return SLOT_COUNT; }
    public String shippingLevelLabel() { return "27格"; }
    public IItemHandler getAutomationHandler() { return owner == null ? null : automationHandler; }
    public Container createMenuContainer() { return new CrateContainer(this); }

    private void changed() {
        setChanged();
        if (level instanceof ServerLevel serverLevel) serverLevel.sendBlockUpdated(worldPosition, getBlockState(), getBlockState(), 3);
    }

    @Override
    protected void saveAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.saveAdditional(tag, registries);
        if (owner != null) tag.putUUID("owner", owner);
        tag.putString("owner_name", ownerName == null ? "" : ownerName);
        tag.putLong("last_settlement_day", lastSettlementDay);
        ContainerHelper.saveAllItems(tag, items, registries);
    }

    @Override
    protected void loadAdditional(CompoundTag tag, HolderLookup.Provider registries) {
        super.loadAdditional(tag, registries);
        owner = tag.hasUUID("owner") ? tag.getUUID("owner") : null;
        ownerName = tag.getString("owner_name");
        lastSettlementDay = tag.contains("last_settlement_day") ? tag.getLong("last_settlement_day") : Long.MIN_VALUE;
        ContainerHelper.loadAllItems(tag, items, registries);
        while (items.size() < SLOT_COUNT) items.add(ItemStack.EMPTY);
        if (items.size() > SLOT_COUNT) items.subList(SLOT_COUNT, items.size()).clear();
    }

    /** Called by the block-entity ticker: only loaded crates are ever considered for settlement. */
    public static void serverTick(Level level, BlockPos pos, BlockState state, ShippingCrateBlockEntity crate) {
        if (!(level instanceof ServerLevel serverLevel) || level.isClientSide || ownerIsMissing(crate)) return;
        if (serverLevel != serverLevel.getServer().overworld()) return;
        long dayTime = serverLevel.getDayTime();
        // Vanilla dayTime 18,000 is 00:00 (midnight); tick 0 is 06:00.
        if (Math.floorMod(dayTime, TICKS_PER_DAY) != 18_000L) return;
        long gameDay = Math.floorDiv(dayTime + 6_000L, TICKS_PER_DAY);
        if (crate.lastSettlementDay == gameDay) return;
        crate.lastSettlementDay = gameDay;
        crate.setChanged();
        CrateSavedData quota = CrateSavedData.get(serverLevel.getServer());
        if (!quota.canUse(crate.owner, gameDay, ShippingCrateConfig.QUOTA_REFRESH.get(), ShippingCrateConfig.QUOTA_PER_REFRESH.get())) return;
        crate.settle(serverLevel, quota, gameDay);
    }

    private static boolean ownerIsMissing(ShippingCrateBlockEntity crate) { return crate.owner == null; }

    private void settle(ServerLevel level, CrateSavedData quota, long gameDay) {
        if (isEmpty()) return;
        long total = 0L;
        int soldCount = 0;
        int[] soldBySlot = new int[SLOT_COUNT];
        java.util.Map<Integer, Integer> ruleTaken = new java.util.HashMap<>();
        for (int i = 0; i < SLOT_COUNT; i++) {
            ItemStack stack = items.get(i);
            if (stack.isEmpty()) continue;
            ShippingRules.Rule rule = ShippingRules.match(stack);
            if (rule == null) {
                // Unpriced items use the pack's fixed fallback value, except currency items
                // protected by Module-Shop's anti-arbitrage setting.
                if (CurrencySettlement.isBlockingBuybackAndShipping(stack, level.registryAccess())) continue;
                int count = stack.getCount();
                long stackTotal = UNPRICED_ITEM_PRICE * count;
                total = Long.MAX_VALUE - total < stackTotal ? Long.MAX_VALUE : total + stackTotal;
                soldBySlot[i] = count;
                soldCount += count;
                continue;
            }
            PriceSpec price = rule.resolvePriceSpec();
            if (!price.isValid() || (price.mode != PriceSpec.CurrencyMode.STAR_ONLY
                    && price.mode != PriceSpec.CurrencyMode.EITHER)) continue;
            int count = stack.getCount();
            if (rule.dailyMax() > 0) {
                int remainingForRule = Math.max(0, rule.dailyMax() - ruleTaken.getOrDefault(rule.line(), 0));
                count = Math.min(count, remainingForRule);
            }
            if (count <= 0) continue;
            ruleTaken.merge(rule.line(), count, Integer::sum);
            long unitPrice = price.starPrice;
            long stackTotal = unitPrice > 0 && count > Long.MAX_VALUE / unitPrice ? Long.MAX_VALUE : unitPrice * count;
            total = Long.MAX_VALUE - total < stackTotal ? Long.MAX_VALUE : total + stackTotal;
            soldBySlot[i] = count;
            soldCount += count;
        }
        if (total <= 0 || soldCount <= 0) return;

        ApiResult<Long> payout = ModuleShopApi.economy().add(owner, total, "实体出货箱结算");
        if (payout == null || !payout.isOk()) return;
        for (int i = 0; i < SLOT_COUNT; i++) {
            int count = soldBySlot[i];
            if (count <= 0) continue;
            ItemStack stack = items.get(i);
            items.set(i, stack.getCount() > count ? stack.copyWithCount(stack.getCount() - count) : ItemStack.EMPTY);
        }
        if (ShippingCrateConfig.QUOTA_PER_REFRESH.get() > 0) {
            quota.consume(owner, gameDay, ShippingCrateConfig.QUOTA_REFRESH.get());
        }
        changed();
        ServerPlayer online = level.getServer().getPlayerList().getPlayer(owner);
        if (online != null) {
            long actual = payout.value() == null ? total : payout.value();
            showReceipt(online, soldCount, actual, ModuleShopApi.economy().currencyName());
        }
    }

    private static void showReceipt(ServerPlayer player, int soldCount, long amount, String currencyName) {
        var connection = player.connection;
        connection.send(new ClientboundSetTitlesAnimationPacket(5, 70, 15));
        connection.send(new ClientboundSetSubtitleTextPacket(net.minecraft.network.chat.Component.translatable(
                "message.module_shop_shipping_crate.receipt.details", soldCount, currencyName, amount)
                .withStyle(ChatFormatting.YELLOW).withStyle(ChatFormatting.BOLD)));
        connection.send(new ClientboundSetTitleTextPacket(net.minecraft.network.chat.Component.literal("✦ ")
                .withStyle(ChatFormatting.GREEN).withStyle(ChatFormatting.BOLD)
                .append(net.minecraft.network.chat.Component.translatable(
                        "message.module_shop_shipping_crate.receipt.title")
                        .withStyle(ChatFormatting.GREEN).withStyle(ChatFormatting.BOLD))
                .append(net.minecraft.network.chat.Component.literal(" ✦")
                        .withStyle(ChatFormatting.GREEN).withStyle(ChatFormatting.BOLD))));
    }

    private boolean isEmpty() {
        for (ItemStack stack : items) if (!stack.isEmpty()) return false;
        return true;
    }

    private static final class CrateContainer implements Container {
        private final ShippingCrateBlockEntity crate;
        private CrateContainer(ShippingCrateBlockEntity crate) { this.crate = crate; }
        @Override public int getContainerSize() { return SLOT_COUNT; }
        @Override public boolean isEmpty() { return crate.isEmpty(); }
        @Override public ItemStack getItem(int slot) { return slot >= 0 && slot < SLOT_COUNT ? crate.items.get(slot) : ItemStack.EMPTY; }
        @Override public ItemStack removeItem(int slot, int amount) {
            if (slot < 0 || slot >= SLOT_COUNT) return ItemStack.EMPTY;
            ItemStack result = ContainerHelper.removeItem(crate.items, slot, amount);
            if (!result.isEmpty()) crate.changed();
            return result;
        }
        @Override public ItemStack removeItemNoUpdate(int slot) {
            if (slot < 0 || slot >= SLOT_COUNT) return ItemStack.EMPTY;
            ItemStack result = crate.items.get(slot);
            crate.items.set(slot, ItemStack.EMPTY);
            if (!result.isEmpty()) crate.changed();
            return result;
        }
        @Override public void setItem(int slot, ItemStack stack) {
            if (slot < 0 || slot >= SLOT_COUNT) return;
            ItemStack copy = stack.copy();
            if (copy.getCount() > getMaxStackSize()) copy.setCount(getMaxStackSize());
            crate.items.set(slot, copy);
            crate.changed();
        }
        @Override public void setChanged() { crate.changed(); }
        @Override public boolean stillValid(Player player) { return crate.canUse(player) && Container.stillValidBlockEntity(crate, player); }
        @Override public int getMaxStackSize() { return 64; }
        @Override public void clearContent() {
            for (int i = 0; i < SLOT_COUNT; i++) crate.items.set(i, ItemStack.EMPTY);
            crate.changed();
        }
    }

    private static final class ShippingInputHandler implements IItemHandler {
        private final ShippingCrateBlockEntity crate;
        private ShippingInputHandler(ShippingCrateBlockEntity crate) { this.crate = crate; }
        @Override public int getSlots() { return SLOT_COUNT; }
        @Override public ItemStack getStackInSlot(int slot) { return slot >= 0 && slot < SLOT_COUNT ? crate.items.get(slot).copy() : ItemStack.EMPTY; }
        @Override public ItemStack insertItem(int slot, ItemStack stack, boolean simulate) {
            if (stack.isEmpty() || slot < 0 || slot >= SLOT_COUNT) return stack;
            ItemStack existing = crate.items.get(slot);
            if (!existing.isEmpty() && !ItemStack.isSameItemSameComponents(existing, stack)) return stack;
            int max = Math.min(stack.getMaxStackSize(), getSlotLimit(slot));
            int room = existing.isEmpty() ? max : max - existing.getCount();
            int moved = Math.min(Math.max(0, room), stack.getCount());
            if (moved <= 0) return stack;
            if (!simulate) {
                if (existing.isEmpty()) crate.items.set(slot, stack.copyWithCount(moved));
                else existing.grow(moved);
                crate.changed();
            }
            return moved == stack.getCount() ? ItemStack.EMPTY : stack.copyWithCount(stack.getCount() - moved);
        }
        @Override public ItemStack extractItem(int slot, int amount, boolean simulate) { return ItemStack.EMPTY; }
        @Override public int getSlotLimit(int slot) { return 64; }
        @Override public boolean isItemValid(int slot, ItemStack stack) { return true; }
    }
}
