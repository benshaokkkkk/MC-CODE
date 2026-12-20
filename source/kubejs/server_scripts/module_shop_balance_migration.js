// One-time migration from the retired custom Gear Coin wallet into Module-Shop's virtual wallet.
(function () {
  var ModuleShopApi = Java.loadClass('cn.autoforged.module_shop.api.ModuleShopApi');
  var oldWalletKey = 'cszwGearCoins';
  var migrationMarker = 'cszwGearCoinsMigratedToModuleShop';

  PlayerEvents.loggedIn(event => {
    var player = event.player;
    if (!player) return;

    var data = player.persistentData;
    if (data.getBoolean(migrationMarker)) return;

    var oldBalance = Math.max(0, data.getInt(oldWalletKey));
    if (oldBalance === 0) {
      data.putBoolean(migrationMarker, true);
      return;
    }

    try {
      var result = ModuleShopApi.economy().add(player.uuid, oldBalance, '旧齿轮币余额迁移');
      if (!result || !result.isOk()) {
        console.error('[模块商店] 玩家 ' + player.username + ' 的旧齿轮币余额迁移失败，稍后重试: ' + (result ? result.message() : '无结果'));
        return;
      }

      data.putBoolean(migrationMarker, true);
      console.info('[模块商店] 已为玩家 ' + player.username + ' 迁移旧齿轮币余额: ' + oldBalance);
    } catch (error) {
      console.error('[模块商店] 玩家 ' + player.username + ' 的旧齿轮币余额迁移出错，稍后重试: ' + error);
    }
  });
})();
