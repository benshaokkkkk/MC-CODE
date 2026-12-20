# Module-Shop Create Auto Sell Box bridge

Adds a physical 27-slot box to the pack. NeoForge item-handler capability is exposed for automation (including Create funnels), and only allows automated insertion. The owner claims it by opening it once; items with a positive price are sold every second into that owner's Module-Shop wallet.

Prices are read from `config/module_shop_create_sellbox/prices.json` (the pack ships a default file). Unpriced items remain in the box. Breaking the block drops its contents. The block works without direct references to Create classes, but requires Module-Shop 1.8.5+ and NeoForge 21.1.x. It has not yet received in-game Create integration testing.

Build on Java 21 / Gradle 8.10.2:

```sh
gradle clean jar
cp build/libs/cszw_module_shop_bridge-1.0.0.jar ../source/bundled/
```
