# 实体出货箱（Module-Shop Shipping Crate）

NeoForge 1.21.1 add-on for Module-Shop 1.8.5. It adds the player-placeable **实体出货箱**. Its inventory is stored on the block entity and is independent of the player's portable Module-Shop shipping bin.

## Placed crate behavior

- Fixed 27 slots; no level or capacity upgrades. The player who places it becomes owner; only that player may open or break it.
- Any item can be inserted through the UI. Items with a valid Module-Shop shipping rule use that price; items without a matching price sell for 2 gear coins each. Module-Shop anti-arbitrage currency items remain blocked. Sales settle at game midnight.
- Create automation can insert items but cannot extract them.
- The server config `config/module_shop_shipping_crate-server.toml` controls per-player placed-crate settlement quota. `quotaPerRefresh = 0` means unlimited (default); `quotaRefresh` supports `game_day`, `game_week`, or `never`. Each quota unit allows one loaded crate to settle once. Only crates in loaded chunks are processed.
- A successful settlement credits the player's Module-Shop wallet and displays an in-game receipt title: green “✦ 收据 ✦” with a yellow sold-count and payout line. It does not send a chat message.
- Breaking the block drops its stored contents. The block uses the vanilla barrel model/texture as a placeholder.

## Current scope and caveats

The Module-Shop core's portable-bin menu, level-up price display, and level-three recipe unlock are separate core-mod changes and are not implemented by this add-on alone. This repository version is not ready to publish until those core changes are integrated and the full pack is built and tested. The crafting JSON currently defines the requested iron-block / chest / barrel / diamond-block shape, but it does not itself enforce a level-three unlock.

Physical-currency-only shipping rules are left unsold by this add-on; star-compatible rules are credited through Module-Shop's economy API. The receipt uses Minecraft's standard title overlay; the visual layout has not yet been verified in-game.

## Build

Requires Java 21 and Gradle 8.10.2. From the repository root:

```sh
gradle -p module-shop-shipping-crate clean jar
```

Compile-only dependency: `source/bundled/Module-Shop-1.8.5-for-NeoForge-1.21.1.jar`.
