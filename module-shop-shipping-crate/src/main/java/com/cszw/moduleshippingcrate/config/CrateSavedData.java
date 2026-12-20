package com.cszw.moduleshippingcrate.config;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.level.storage.DimensionDataStorage;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Persisted per-player quota for placed-crate settlements. */
public final class CrateSavedData extends SavedData {
    private static final String FILE_ID = "module_shop_shipping_crates";
    private final Map<UUID, Quota> quotas = new HashMap<>();

    private static final class Quota {
        long period = Long.MIN_VALUE;
        int used;
    }

    private static final Factory<CrateSavedData> FACTORY = new Factory<>(CrateSavedData::new, CrateSavedData::load);

    public static CrateSavedData get(MinecraftServer server) {
        DimensionDataStorage storage = server.overworld().getDataStorage();
        return storage.computeIfAbsent(FACTORY, FILE_ID);
    }

    private static long period(long gameDay, String refresh) {
        return switch (refresh) {
            case "game_day" -> gameDay;
            case "game_week" -> Math.floorDiv(gameDay, 7L);
            default -> 0L;
        };
    }

    public boolean canUse(UUID owner, long gameDay, String refresh, int limit) {
        if (limit <= 0) return true;
        Quota quota = quotas.computeIfAbsent(owner, ignored -> new Quota());
        long current = period(gameDay, refresh);
        if (quota.period != current) {
            quota.period = current;
            quota.used = 0;
            setDirty();
        }
        return quota.used < limit;
    }

    public void consume(UUID owner, long gameDay, String refresh) {
        Quota quota = quotas.computeIfAbsent(owner, ignored -> new Quota());
        long current = period(gameDay, refresh);
        if (quota.period != current) {
            quota.period = current;
            quota.used = 0;
        }
        quota.used++;
        setDirty();
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        CompoundTag entries = new CompoundTag();
        quotas.forEach((uuid, quota) -> {
            CompoundTag entry = new CompoundTag();
            entry.putLong("period", quota.period);
            entry.putInt("used", quota.used);
            entries.put(uuid.toString(), entry);
        });
        tag.put("quotas", entries);
        return tag;
    }

    public static CrateSavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        CrateSavedData data = new CrateSavedData();
        CompoundTag entries = tag.getCompound("quotas");
        for (String key : entries.getAllKeys()) {
            try {
                CompoundTag entry = entries.getCompound(key);
                Quota quota = new Quota();
                quota.period = entry.getLong("period");
                quota.used = Math.max(0, entry.getInt("used"));
                data.quotas.put(UUID.fromString(key), quota);
            } catch (IllegalArgumentException ignored) {
                // Ignore malformed legacy/admin-edited UUID keys.
            }
        }
        return data;
    }
}
