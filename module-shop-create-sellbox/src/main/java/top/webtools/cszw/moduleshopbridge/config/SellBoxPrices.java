package top.webtools.cszw.moduleshopbridge.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.fml.loading.FMLPaths;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class SellBoxPrices {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Map<ResourceLocation, Long> PRICES = new ConcurrentHashMap<>();
    private static final Path FILE = FMLPaths.CONFIGDIR.get().resolve("module_shop_create_sellbox/prices.json");

    private SellBoxPrices() {}

    public static synchronized void load() {
        try {
            Files.createDirectories(FILE.getParent());
            if (!Files.exists(FILE)) {
                JsonObject defaults = new JsonObject();
                defaults.addProperty("minecraft:iron_ingot", 8);
                defaults.addProperty("minecraft:copper_ingot", 4);
                defaults.addProperty("minecraft:gold_ingot", 12);
                defaults.addProperty("minecraft:diamond", 32);
                Files.writeString(FILE, GSON.toJson(defaults) + System.lineSeparator(), StandardCharsets.UTF_8);
            }
            JsonObject root = JsonParser.parseString(Files.readString(FILE, StandardCharsets.UTF_8)).getAsJsonObject();
            PRICES.clear();
            for (Map.Entry<String, JsonElement> entry : root.entrySet()) {
                ResourceLocation id = ResourceLocation.tryParse(entry.getKey());
                if (id == null || !entry.getValue().isJsonPrimitive() || !entry.getValue().getAsJsonPrimitive().isNumber()) continue;
                long price = entry.getValue().getAsLong();
                if (price > 0) PRICES.put(id, price);
            }
        } catch (Exception error) {
            System.err.println("[Module-Shop 自动收购箱] 无法读取价格表 " + FILE + ": " + error);
        }
    }

    public static long get(ResourceLocation itemId) {
        return PRICES.getOrDefault(itemId, 0L);
    }
}
