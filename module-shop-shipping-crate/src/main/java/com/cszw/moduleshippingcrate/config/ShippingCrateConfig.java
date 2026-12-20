package com.cszw.moduleshippingcrate.config;

import net.neoforged.fml.ModLoadingContext;
import net.neoforged.neoforge.common.ModConfigSpec;
import net.neoforged.fml.config.ModConfig;

/** Server-side administrator settings for placed-crate settlement quotas. */
public final class ShippingCrateConfig {
    private static final ModConfigSpec.Builder BUILDER = new ModConfigSpec.Builder();
    public static final ModConfigSpec.IntValue QUOTA_PER_REFRESH;
    public static final ModConfigSpec.ConfigValue<String> QUOTA_REFRESH;
    public static final ModConfigSpec SPEC;

    static {
        BUILDER.push("placed_shipping_crate");
        QUOTA_PER_REFRESH = BUILDER
                .comment("Number of placed shipping crates each player may settle per refresh. 0 = unlimited (default).")
                .defineInRange("quotaPerRefresh", 0, 0, 1_000_000);
        QUOTA_REFRESH = BUILDER
                .comment("Quota refresh schedule: game_day, game_week, or never. Settlement itself always runs at game midnight.")
                .define("quotaRefresh", "game_day", value -> value instanceof String s
                        && (s.equals("game_day") || s.equals("game_week") || s.equals("never")));
        BUILDER.pop();
        SPEC = BUILDER.build();
    }

    private ShippingCrateConfig() {}

    public static void register() {
        ModLoadingContext.get().registerConfig(ModConfig.Type.SERVER, SPEC, "module_shop_shipping_crate-server.toml");
    }
}
