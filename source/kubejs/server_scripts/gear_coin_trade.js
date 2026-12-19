// 齿轮币交易：玩家专属虚拟钱包与服务端权威交易逻辑。
// 钱包存于每个玩家自己的 KubeJS persistentData，不使用全局共享余额，也不是可持有物品。
// Keep declarations local to avoid collisions with client script globals.
(function () {
var GearShopCompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');
var gearShopWalletKey = 'cszwGearCoins';

var gearShopServerCatalog = {
  walletKey: 'cszwGearCoins',
  categories: [
    { id: 'shop_sells', name: '商店出售', products: [
      { id: 'buy_raw_iron', item: 'minecraft:raw_iron', mode: 'buy', price: 10 },
      { id: 'buy_raw_copper', item: 'minecraft:raw_copper', mode: 'buy', price: 8 },
      { id: 'buy_raw_gold', item: 'minecraft:raw_gold', mode: 'buy', price: 12 },
      { id: 'buy_diamond', item: 'minecraft:diamond', mode: 'buy', price: 32 }
    ] },
    { id: 'shop_buys', name: '商店收购', products: [
      { id: 'sell_iron_ingot', item: 'minecraft:iron_ingot', mode: 'sell', price: 8 },
      { id: 'sell_gold_ingot', item: 'minecraft:gold_ingot', mode: 'sell', price: 12 },
      { id: 'sell_diamond', item: 'minecraft:diamond', mode: 'sell', price: 32 }
    ] }
  ]
};
try {
  // Read directly into the predeclared fallback: Rhino may reject new var declarations during script reload.
  gearShopServerCatalog = JsonIO.read('kubejs/config/gear_coin_trade.json') || gearShopServerCatalog;
  if (gearShopServerCatalog && gearShopServerCatalog.walletKey) gearShopWalletKey = String(gearShopServerCatalog.walletKey);
} catch (error) {
  console.error('[齿轮币交易] 读取 kubejs/config/gear_coin_trade.json 失败，使用内置商品表: ' + error);
}

var gearShopServerProducts = {};
var gearShopCategories = gearShopServerCatalog.categories || [];
for (var categoryIndex = 0; categoryIndex < gearShopCategories.length; categoryIndex++) {
  var category = gearShopCategories[categoryIndex];
  var categoryProducts = category.products || [];
  for (var productIndex = 0; productIndex < categoryProducts.length; productIndex++) {
    var product = categoryProducts[productIndex];
    if (!product || !product.id || !product.item || !product.mode) continue;
    var price = Math.floor(Number(product.price));
    if (!Number.isSafeInteger(price) || price <= 0) continue;
    gearShopServerProducts[String(product.id)] = {
      id: String(product.id),
      item: String(product.item),
      mode: String(product.mode),
      price: price
    };
  }
}

function getPlayerGearCoins(player) {
  return Math.max(0, player.persistentData.getInt(gearShopWalletKey));
}

function setPlayerGearCoins(player, amount) {
  var safeAmount = Math.max(0, Math.min(2147483647, Math.floor(Number(amount) || 0)));
  player.persistentData.putInt(gearShopWalletKey, safeAmount);
  return safeAmount;
}

function sendGearShopBalance(player) {
  var response = new GearShopCompoundTag();
  response.putInt('balance', getPlayerGearCoins(player));
  player.sendData('cszw_shop_balance', response);
}

function sendGearShopTradeResponse(player, ok, message) {
  var response = new GearShopCompoundTag();
  response.putInt('balance', getPlayerGearCoins(player));
  response.putBoolean('ok', Boolean(ok));
  response.putString('message', String(message || ''));
  player.sendData('cszw_shop_trade_response', response);
}

function countPlayerItem(player, itemId) {
  var inventory = player.inventory;
  var total = 0;
  for (var slot = 0; slot < 36; slot++) {
    var stack = inventory.getItem(slot);
    if (stack && !stack.isEmpty() && String(stack.id) === itemId) total += stack.count;
  }
  return total;
}

function removePlayerItems(player, itemId, amount) {
  var inventory = player.inventory;
  var remaining = amount;
  for (var slot = 0; slot < 36 && remaining > 0; slot++) {
    var stack = inventory.getItem(slot);
    if (!stack || stack.isEmpty() || String(stack.id) !== itemId) continue;
    var removeCount = Math.min(remaining, stack.count);
    inventory.removeItem(slot, removeCount);
    remaining -= removeCount;
  }
  return remaining === 0;
}

NetworkEvents.dataReceived('cszw_shop_balance_request', event => {
  if (!event.player) return;
  sendGearShopBalance(event.player);
});

NetworkEvents.dataReceived('cszw_shop_trade_request', event => {
  var player = event.player;
  var request = event.data;
  if (!player || !request) return;

  var productId = request.getString('product');
  var quantity = request.getInt('quantity');
  var product = gearShopServerProducts[productId];

  if (!product) {
    sendGearShopTradeResponse(player, false, '商品信息无效');
    return;
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) {
    sendGearShopTradeResponse(player, false, '购买数量无效');
    return;
  }

  var totalPrice = product.price * quantity;
  if (!Number.isSafeInteger(totalPrice) || totalPrice > 2147483647) {
    sendGearShopTradeResponse(player, false, '交易金额超出上限');
    return;
  }

  if (product.mode === 'buy') {
    var balance = getPlayerGearCoins(player);
    if (balance < totalPrice) {
      sendGearShopTradeResponse(player, false, '齿轮币不够');
      return;
    }

    // 先扣除本玩家钱包余额，再将物品分成合法堆叠丢在玩家脚下。
    setPlayerGearCoins(player, balance - totalPrice);
    var remaining = quantity;
    try {
      while (remaining > 0) {
        var stackCount = Math.min(64, remaining);
        player.spawnAtLocation(Item.of(product.item, stackCount));
        remaining -= stackCount;
      }
    } catch (error) {
      setPlayerGearCoins(player, balance);
      console.error('[齿轮币交易] 发放商品失败: ' + error);
      sendGearShopTradeResponse(player, false, '商品发放失败，齿轮币已退回');
      return;
    }

    sendGearShopTradeResponse(player, true, `购买成功：${quantity} 件，消费 ${totalPrice} 齿轮币`);
    return;
  }

  if (product.mode === 'sell') {
    var available = countPlayerItem(player, product.item);
    if (available < quantity) {
      sendGearShopTradeResponse(player, false, '物品数量不足');
      return;
    }

    // 只有确认背包中有足量物品后才移除并结算到当前玩家自己的钱包。
    if (!removePlayerItems(player, product.item, quantity)) {
      sendGearShopTradeResponse(player, false, '物品扣除失败，交易未完成');
      return;
    }
    var balance = getPlayerGearCoins(player);
    if (balance > 2147483647 - totalPrice) {
      // 极端情况下钱包到达整数上限时，返还刚才扣除的物品。
      for (var remaining = quantity; remaining > 0; remaining -= 64) {
        player.spawnAtLocation(Item.of(product.item, Math.min(64, remaining)));
      }
      sendGearShopTradeResponse(player, false, '齿轮币仓库已达上限');
      return;
    }
    setPlayerGearCoins(player, balance + totalPrice);
    sendGearShopTradeResponse(player, true, `出售成功：${quantity} 件，获得 ${totalPrice} 齿轮币`);
    return;
  }

  sendGearShopTradeResponse(player, false, '交易类型无效');
});
})();
