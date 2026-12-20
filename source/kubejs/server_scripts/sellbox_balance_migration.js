// One-time migration for legacy custom Gear Coin balances into SellBoxShop.
// Players already migrated to Module-Shop in 1.4.3-yp need to transfer that wallet manually;
// this script deliberately avoids crediting their stale legacy balance a second time.
(function () {
  var oldWalletKey = 'cszwGearCoins';
  var oldModuleShopMarker = 'cszwGearCoinsMigratedToModuleShop';
  var migrationMarker = 'cszwGearCoinsMigratedToSellBox';

  PlayerEvents.loggedIn(event => {
    var player = event.player;
    if (!player) return;

    var data = player.persistentData;
    if (data.getBoolean(migrationMarker)) return;

    if (data.getBoolean(oldModuleShopMarker)) {
      data.putBoolean(migrationMarker, true);
      console.warn('[SellBoxShop] ' + player.username + ' already migrated their legacy balance to Module-Shop; the Module-Shop wallet is not auto-imported. Transfer the saved balance manually if needed.');
      return;
    }

    var oldBalance = Math.max(0, data.getInt(oldWalletKey));
    if (oldBalance === 0) {
      data.putBoolean(migrationMarker, true);
      return;
    }

    try {
      var result = player.server.runCommandSilent('sellbox eco give ' + player.username + ' ' + oldBalance);
      if (result <= 0) {
        console.error('[SellBoxShop] Failed to migrate legacy balance for ' + player.username + '; will retry on next login.');
        return;
      }
      data.putBoolean(migrationMarker, true);
      console.info('[SellBoxShop] Migrated legacy Gear Coin balance for ' + player.username + ': ' + oldBalance);
    } catch (error) {
      console.error('[SellBoxShop] Balance migration failed for ' + player.username + '; will retry on next login: ' + error);
    }
  });
})();
