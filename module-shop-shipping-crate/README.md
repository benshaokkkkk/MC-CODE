# Module-Shop Shipping Crate

A small NeoForge 1.21.1 add-on for the bundled Module-Shop 1.8.5. It adds a barrel-looking physical access block for the same per-player shipping inventory already used by Module-Shop.

## Intended behavior

- The player who places the block becomes its owner. Only that owner can open or break it.
- Its slots are the owner's real Module-Shop `ShippingBin` slots, not a second inventory or wallet. The Module-Shop shipping page and this block show the same items.
- Slot count follows the owner's Module-Shop shipping level and `shippingLevelSlots` configuration. Existing Module-Shop prices, item rules, per-item quotas, daily payout cap, upgrade pricing, and settlement schedule remain authoritative.
- The owner can put in and take out any items through the block UI. Items accepted by Module-Shop's shipping rules sell at the normal settlement; other items remain in the shared inventory until removed.
- A NeoForge `IItemHandler` capability is exposed for automation such as Create funnels. It supports insertion only, to avoid machines extracting the owner's goods. Automation pauses while the owner has Module-Shop's own shipping-bin menu open, preventing the core mod's open-menu snapshot from overwriting concurrent machine changes.
- Breaking the access block does not drop or erase the shared inventory. The owner can still access it through Module-Shop's own shipping page.
- The block currently reuses the vanilla barrel model and texture as a placeholder.

## Build

Requires Java 21 and Gradle 8.10.2. From the repository root:

```sh
gradle -p module-shop-shipping-crate clean jar
```

The project compiles against `source/bundled/Module-Shop-1.8.5-for-NeoForge-1.21.1.jar` and is intentionally coupled to that Module-Shop data model. A Java 21 / Gradle 8.10.2 CI build succeeded on 2026-12-20. It has not yet been tested in-game, bundled into a modpack release, or verified for Create behavior; do not treat it as a released or game-tested mod.
