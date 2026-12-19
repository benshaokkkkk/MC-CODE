// 齿轮币交易：客户端商店界面与商品详情。商品与分类从 kubejs/config/gear_coin_trade.json 读取。
// V 打开商店；Esc 从详情返回商店，再按 Esc 关闭商店。
// Keep declarations file-local so client/server script scopes cannot redeclare shared names.
(function () {
var gearShopOpen = false;
var gearShopBalance = 0;
var gearShopSelectedTab = 0;
var gearShopSelectedProduct = null;
var gearShopQuantityText = '1';
var gearShopQuantityFocused = true;
var gearShopLayout = null;
var gearShopToast = '';
var gearShopToastTicks = 0;
var gearShopSuppressPauseScreen = false;
var gearShopResumeOverlay = false;
var gearShopSavedHotbar = 0;
var gearShopPending = false;

var GearShopMinecraft = Java.loadClass('net.minecraft.client.Minecraft');
var GearShopCompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');
var GearShopRenderPost = Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post');
var GearShopRenderOverlayPre = Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiOverlayEvent$Pre');
var GearShopMousePre = Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$MouseButton$Pre');
var GearShopKeyInput = Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$Key');

var gearShopCatalog = {
  walletKey: 'cszwGearCoins',
  categories: [
    { id: 'shop_sells', name: '商店出售', products: [
      { id: 'buy_raw_iron', name: '粗铁矿', item: 'minecraft:raw_iron', mode: 'buy', price: 10 },
      { id: 'buy_raw_copper', name: '粗铜', item: 'minecraft:raw_copper', mode: 'buy', price: 8 },
      { id: 'buy_raw_gold', name: '粗金', item: 'minecraft:raw_gold', mode: 'buy', price: 12 },
      { id: 'buy_diamond', name: '钻石', item: 'minecraft:diamond', mode: 'buy', price: 32 }
    ] },
    { id: 'shop_buys', name: '商店收购', products: [
      { id: 'sell_iron_ingot', name: '铁锭', item: 'minecraft:iron_ingot', mode: 'sell', price: 8 },
      { id: 'sell_gold_ingot', name: '金锭', item: 'minecraft:gold_ingot', mode: 'sell', price: 12 },
      { id: 'sell_diamond', name: '钻石', item: 'minecraft:diamond', mode: 'sell', price: 32 }
    ] }
  ]
};
try {
  // Read directly into the predeclared fallback: Rhino may reject new var declarations during script reload.
  gearShopCatalog = JsonIO.read('kubejs/config/gear_coin_trade.json') || gearShopCatalog;
} catch (error) {
  console.error('[齿轮币交易] 读取 kubejs/config/gear_coin_trade.json 失败，使用内置商品表: ' + error);
}

function getGearShopCategories() {
  return gearShopCatalog.categories || [];
}

function getGearShopProducts() {
  var categories = getGearShopCategories();
  var category = categories[gearShopSelectedTab];
  return category && category.products ? category.products : [];
}

function makeGearShopLayout(width, height) {
  // Keep generous world margins; the store should not cover almost the whole HUD.
  var panelW = Math.floor(width * 0.84);
  var panelH = Math.floor(height * 0.76);
  var panelX = Math.floor((width - panelW) / 2);
  var panelY = Math.floor((height - panelH) / 2);
  var categories = getGearShopCategories();

  var tabs = [];
  var tabX = panelX + Math.floor(panelW * 0.018);
  var tabW = Math.floor(panelW * 0.15);
  var tabGap = Math.floor(panelH * 0.022);
  var tabTop = panelY + Math.floor(panelH * 0.12);
  var tabH = Math.max(28, Math.floor((panelH * 0.62 - tabGap * Math.max(0, categories.length - 1)) / Math.max(1, categories.length)));
  for (var i = 0; i < categories.length; i++) {
    tabs.push({ x: tabX, y: tabTop + i * (tabH + tabGap), w: tabW, h: tabH });
  }

  var gridX = panelX + Math.floor(panelW * 0.19);
  var gridY = panelY + Math.floor(panelH * 0.075);
  var gridW = Math.floor(panelW * 0.785);
  var gridH = Math.floor(panelH * 0.80);
  var cardGapX = Math.max(6, Math.floor(panelW * 0.008));
  var cardGapY = Math.max(6, Math.floor(panelH * 0.015));
  var cardColumns = 5;
  var cardRows = 3;
  var cardW = Math.floor((gridW - cardGapX * (cardColumns - 1)) / cardColumns);
  var cardH = Math.floor((gridH - cardGapY * (cardRows - 1)) / cardRows);
  var cards = [];
  for (var row = 0; row < cardRows; row++) {
    for (var col = 0; col < cardColumns; col++) {
      cards.push({
        x: gridX + col * (cardW + cardGapX),
        y: gridY + row * (cardH + cardGapY),
        w: cardW,
        h: cardH
      });
    }
  }

  var modalW = Math.min(Math.floor(width * 0.46), 460);
  var modalH = Math.min(Math.floor(height * 0.48), 300);
  var modal = {
    x: Math.floor((width - modalW) / 2),
    y: Math.floor((height - modalH) / 2),
    w: modalW,
    h: modalH
  };
  modal.image = { x: modal.x + Math.floor(modal.w * 0.07), y: modal.y + Math.floor(modal.h * 0.12), w: Math.floor(modal.w * 0.34), h: Math.floor(modal.h * 0.47) };
  modal.name = { x: modal.x + Math.floor(modal.w * 0.48), y: modal.y + Math.floor(modal.h * 0.14) };
  modal.input = { x: modal.x + Math.floor(modal.w * 0.48), y: modal.y + Math.floor(modal.h * 0.39), w: Math.floor(modal.w * 0.43), h: Math.max(28, Math.floor(modal.h * 0.14)) };
  modal.confirm = { x: modal.x + Math.floor(modal.w * 0.62), y: modal.y + Math.floor(modal.h * 0.78), w: Math.floor(modal.w * 0.29), h: Math.max(30, Math.floor(modal.h * 0.13)) };
  // Keep explicit property names: the bundled KubeJS Rhino parser rejects ES6 object shorthand.
  return {
    width: width,
    height: height,
    panelX: panelX,
    panelY: panelY,
    panelW: panelW,
    panelH: panelH,
    tabs: tabs,
    cards: cards,
    modal: modal
  };
}

function gearShopFill(graphics, x1, y1, x2, y2, color) {
  // ARGB literals with alpha (for example 0xBF343434) exceed Java's signed int range.
  graphics.fill(x1, y1, x2, y2, color | 0);
}

function gearShopDrawString(graphics, font, text, x, y, color) {
  graphics.drawString(font, text, x, y, color | 0);
}

function pointInside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function quantityValue() {
  if (!/^\d+$/.test(gearShopQuantityText)) return 0;
  var value = Number(gearShopQuantityText);
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function getInventoryCount(product) {
  var mc = GearShopMinecraft.getInstance();
  if (!mc.player || !product) return 0;
  var total = 0;
  try {
    for (var slot = 0; slot < 36; slot++) {
      var stack = mc.player.inventory.getItem(slot);
      if (stack && !stack.isEmpty() && String(stack.id) === String(product.item)) total += stack.count;
    }
  } catch (error) {
    return 0;
  }
  return total;
}

function getLimitForProduct(product) {
  if (!product) return 0;
  var price = Math.max(0, Number(product.price) || 0);
  if (product.mode === 'buy') return price > 0 ? Math.floor(gearShopBalance / price) : 0;
  return getInventoryCount(product);
}

function currentProductWarning(product, quantity) {
  if (!product || quantity <= 0) return '';
  var limit = getLimitForProduct(product);
  if (quantity <= limit) return '';
  return product.mode === 'buy' ? '齿轮币不够' : '物品数量不足';
}

function closeGearShop() {
  if (!gearShopOpen) return;
  gearShopOpen = false;
  gearShopSelectedProduct = null;
  gearShopLayout = null;
  gearShopPending = false;
  var mc = GearShopMinecraft.getInstance();
  if (mc.player && mc.mouseHandler) mc.mouseHandler.grabMouse();
}

function openGearShopProduct(product) {
  if (!product) return;
  gearShopSelectedProduct = product;
  gearShopQuantityText = '1';
  gearShopQuantityFocused = true;
  gearShopPending = false;
}

function sendGearShopTrade() {
  if (!gearShopSelectedProduct || gearShopPending) return;
  var quantity = quantityValue();
  if (!quantity || currentProductWarning(gearShopSelectedProduct, quantity)) return;

  var mc = GearShopMinecraft.getInstance();
  if (!mc.player) return;
  var data = new GearShopCompoundTag();
  data.putString('product', String(gearShopSelectedProduct.id));
  data.putInt('quantity', quantity);
  gearShopPending = true;
  mc.player.sendData('cszw_shop_trade_request', data);
}

KeyBindEvents.pressed('gear_shop', event => {
  if (!event.player || gearShopOpen) return;

  gearShopOpen = true;
  gearShopSelectedTab = 0;
  gearShopSelectedProduct = null;
  gearShopQuantityText = '1';
  gearShopPending = false;
  gearShopSavedHotbar = event.player.inventory.selected;
  var mc = GearShopMinecraft.getInstance();
  if (mc.mouseHandler) mc.mouseHandler.releaseMouse();
  event.player.sendData('cszw_shop_balance_request');
});

NetworkEvents.dataReceived('cszw_shop_balance', event => {
  if (!event.data) return;
  gearShopBalance = Math.max(0, event.data.getInt('balance'));
});

NetworkEvents.dataReceived('cszw_shop_trade_response', event => {
  if (!event.data) return;
  gearShopBalance = Math.max(0, event.data.getInt('balance'));
  gearShopPending = false;
  gearShopToast = event.data.getString('message') || '';
  gearShopToastTicks = 70;
  if (event.data.getBoolean('ok')) {
    gearShopSelectedProduct = null;
    gearShopQuantityText = '1';
  }
});

NativeEvents.onEvent(GearShopRenderOverlayPre, event => {
  if (!gearShopOpen) return;
  try {
    if (String(event.getOverlay().id().getPath()) === 'chat') event.setCanceled(true);
  } catch (error) {
    // Ignore overlay API differences; the shop renderer remains independent.
  }
});

NativeEvents.onEvent(GearShopRenderPost, event => {
  if (!gearShopOpen) return;

  var mc = GearShopMinecraft.getInstance();
  var graphics = event.getGuiGraphics();
  var width = graphics.guiWidth();
  var height = graphics.guiHeight();
  var layout = makeGearShopLayout(width, height);
  gearShopLayout = layout;

  gearShopFill(graphics, 0, 0, width, height, 0x65000000);
  gearShopFill(graphics, layout.panelX, layout.panelY, layout.panelX + layout.panelW, layout.panelY + layout.panelH, 0xBF343434);
  gearShopFill(graphics, layout.panelX, layout.panelY, layout.panelX + layout.panelW, layout.panelY + 2, 0xFF777777);
  gearShopFill(graphics, layout.panelX, layout.panelY + layout.panelH - 2, layout.panelX + layout.panelW, layout.panelY + layout.panelH, 0xFF252525);
  gearShopFill(graphics, layout.panelX, layout.panelY, layout.panelX + 2, layout.panelY + layout.panelH, 0xFF777777);
  gearShopFill(graphics, layout.panelX + layout.panelW - 2, layout.panelY, layout.panelX + layout.panelW, layout.panelY + layout.panelH, 0xFF252525);

  gearShopDrawString(graphics, mc.font, `齿轮币: ${gearShopBalance}`, Math.floor(width * 0.022), Math.floor(height * 0.028), 0xFFFFDF72);

  var categories = getGearShopCategories();
  for (var i = 0; i < layout.tabs.length; i++) {
    var tab = layout.tabs[i];
    var active = i === gearShopSelectedTab;
    gearShopFill(graphics, tab.x, tab.y, tab.x + tab.w, tab.y + tab.h, active ? 0xFF72DCC0 : 0xFF242424);
    gearShopFill(graphics, tab.x + 3, tab.y + 3, tab.x + tab.w - 3, tab.y + tab.h - 3, 0xBF454545);
    gearShopFill(graphics, tab.x + 5, tab.y + 5, tab.x + 7, tab.y + tab.h - 5, active ? 0xFF72DCC0 : 0xFF777777);
    var label = categories[i] && categories[i].name ? String(categories[i].name) : '';
    if (label) {
      var labelX = tab.x + Math.floor((tab.w - mc.font.width(label)) / 2);
      var labelY = tab.y + Math.floor((tab.h - 9) / 2);
      gearShopDrawString(graphics, mc.font, label, labelX, labelY, active ? 0xFFFFE989 : 0xFFFFFFFF);
    }
  }

  var products = getGearShopProducts();
  for (var i = 0; i < products.length && i < layout.cards.length; i++) {
    var card = layout.cards[i];
    var product = products[i];
    var selected = gearShopSelectedProduct && gearShopSelectedProduct.id === product.id;
    gearShopFill(graphics, card.x, card.y, card.x + card.w, card.y + card.h, selected ? 0xFFFFD65A : 0xDD252525);
    gearShopFill(graphics, card.x + 3, card.y + 3, card.x + card.w - 3, card.y + card.h - 3, 0xA0505050);

    try {
      graphics.renderItem(Item.of(product.item), card.x + Math.floor((card.w - 16) / 2), card.y + 4);
    } catch (error) {
      // An invalid configured item leaves the card blank; the server also validates item IDs.
    }
    var name = String(product.name || '');
    var maxNameWidth = card.w - 6;
    while (name && mc.font.width(name) > maxNameWidth) name = name.substring(0, name.length - 1);
    var nameX = card.x + Math.floor((card.w - mc.font.width(name)) / 2);
    if (name) gearShopDrawString(graphics, mc.font, name, nameX, card.y + card.h - 21, 0xFFFFFFFF);
    var priceLabel = `${Number(product.price) || 0}币`;
    var priceX = card.x + Math.floor((card.w - mc.font.width(priceLabel)) / 2);
    gearShopDrawString(graphics, mc.font, priceLabel, priceX, card.y + card.h - 10, 0xFFFFDF72);
  }

  if (gearShopToastTicks > 0 && gearShopToast) {
    gearShopDrawString(graphics, mc.font, gearShopToast, Math.floor(width * 0.44), Math.floor(height * 0.93), 0xFFFFFFFF);
  }

  if (gearShopSelectedProduct) {
    var modal = layout.modal;
    gearShopFill(graphics, 0, 0, width, height, 0x65000000);
    gearShopFill(graphics, modal.x, modal.y, modal.x + modal.w, modal.y + modal.h, 0xBF343434);
    gearShopFill(graphics, modal.x, modal.y, modal.x + modal.w, modal.y + 2, 0xFF777777);
    gearShopFill(graphics, modal.x, modal.y + modal.h - 2, modal.x + modal.w, modal.y + modal.h, 0xFF252525);
    gearShopFill(graphics, modal.x, modal.y, modal.x + 2, modal.y + modal.h, 0xFF777777);
    gearShopFill(graphics, modal.x + modal.w - 2, modal.y, modal.x + modal.w, modal.y + modal.h, 0xFF252525);

    gearShopFill(graphics, modal.image.x, modal.image.y, modal.image.x + modal.image.w, modal.image.y + modal.image.h, 0x99505050);
    try {
      var image = Item.of(gearShopSelectedProduct.item);
      graphics.renderItem(image, modal.image.x + Math.floor(modal.image.w / 2) - 8, modal.image.y + Math.floor(modal.image.h / 2) - 8);
    } catch (error) {}
    gearShopDrawString(graphics, mc.font, `单价: ${Number(gearShopSelectedProduct.price) || 0} 齿轮币`, modal.image.x, modal.image.y + modal.image.h + 12, 0xFFFFDF72);

    var productName = String(gearShopSelectedProduct.name || '');
    if (productName) gearShopDrawString(graphics, mc.font, productName, modal.name.x, modal.name.y, 0xFFFFFFFF);
    gearShopDrawString(graphics, mc.font, '数量', modal.input.x, modal.input.y - 13, 0xFFEEEEEE);
    gearShopFill(graphics, modal.input.x, modal.input.y, modal.input.x + modal.input.w, modal.input.y + modal.input.h, gearShopQuantityFocused ? 0xFFFFD65A : 0xFF777777);
    gearShopFill(graphics, modal.input.x + 2, modal.input.y + 2, modal.input.x + modal.input.w - 2, modal.input.y + modal.input.h - 2, 0xFF262626);
    gearShopDrawString(graphics, mc.font, gearShopQuantityText, modal.input.x + 8, modal.input.y + Math.floor((modal.input.h - 9) / 2), 0xFFFFFFFF);

    var quantity = quantityValue();
    var unitPrice = Math.max(0, Number(gearShopSelectedProduct.price) || 0);
    var total = unitPrice * quantity;
    if (gearShopSelectedProduct.mode === 'buy') {
      gearShopDrawString(graphics, mc.font, `合计: ${total} 齿轮币`, modal.input.x, modal.input.y + modal.input.h + 11, 0xFFFFDF72);
    } else {
      gearShopDrawString(graphics, mc.font, `可获得: ${total} 齿轮币`, modal.input.x, modal.input.y + modal.input.h + 11, 0xFFFFDF72);
    }

    var warning = currentProductWarning(gearShopSelectedProduct, quantity);
    if (warning) gearShopDrawString(graphics, mc.font, warning, modal.input.x, modal.input.y + modal.input.h + 25, 0xFFFF5555);

    var actionLabel = gearShopSelectedProduct.mode === 'buy' ? '购买' : '出售';
    var actionColor = warning || gearShopPending ? 0xFF999999 : 0xFFFFE989;
    gearShopFill(graphics, modal.confirm.x, modal.confirm.y, modal.confirm.x + modal.confirm.w, modal.confirm.y + modal.confirm.h, 0xFF252525);
    gearShopFill(graphics, modal.confirm.x + 3, modal.confirm.y + 3, modal.confirm.x + modal.confirm.w - 3, modal.confirm.y + modal.confirm.h - 3, 0xBF454545);
    gearShopDrawString(graphics, mc.font, gearShopPending ? '处理中' : actionLabel, modal.confirm.x + Math.floor((modal.confirm.w - mc.font.width(gearShopPending ? '处理中' : actionLabel)) / 2), modal.confirm.y + Math.floor((modal.confirm.h - 9) / 2), actionColor);
  }
});

NativeEvents.onEvent(GearShopKeyInput, event => {
  if (!gearShopOpen || event.getAction() !== 1) return;
  var key = event.getKey();

  if (key === 256) {
    if (gearShopSelectedProduct) {
      gearShopSelectedProduct = null;
      gearShopQuantityText = '1';
      gearShopQuantityFocused = false;
      gearShopPending = false;
      gearShopSuppressPauseScreen = true;
      gearShopResumeOverlay = true;
      return;
    }
    closeGearShop();
    gearShopSuppressPauseScreen = true;
    gearShopResumeOverlay = false;
    return;
  }

  if (!gearShopSelectedProduct || !gearShopQuantityFocused || gearShopPending) return;
  if (key === 259) {
    gearShopQuantityText = gearShopQuantityText.slice(0, -1);
    return;
  }
  if (key === 261) {
    gearShopQuantityText = '';
    return;
  }

  var digit = '';
  if (key >= 48 && key <= 57) digit = String(key - 48);
  else if (key >= 320 && key <= 329) digit = String(key - 320);
  if (digit && gearShopQuantityText.length < 3) {
    var nextValue = Number((gearShopQuantityText || '') + digit);
    if (nextValue <= 999) gearShopQuantityText += digit;
  }
});

NativeEvents.onEvent(GearShopMousePre, event => {
  if (!gearShopOpen) return;
  event.setCanceled(true);
  if (event.getAction() !== 1) return;

  var layout = gearShopLayout;
  if (!layout) return;
  var mc = GearShopMinecraft.getInstance();
  var scale = mc.getWindow().getGuiScale();
  var mouse = {
    x: Math.floor(mc.mouseHandler.xpos() / scale),
    y: Math.floor(mc.mouseHandler.ypos() / scale)
  };

  if (gearShopSelectedProduct) {
    if (pointInside(mouse, layout.modal.input)) {
      gearShopQuantityFocused = true;
      return;
    }
    if (pointInside(mouse, layout.modal.confirm)) {
      sendGearShopTrade();
      return;
    }
    gearShopQuantityFocused = false;
    return;
  }

  for (var i = 0; i < layout.tabs.length; i++) {
    if (pointInside(mouse, layout.tabs[i])) {
      gearShopSelectedTab = i;
      return;
    }
  }

  var products = getGearShopProducts();
  for (var i = 0; i < layout.cards.length; i++) {
    if (pointInside(mouse, layout.cards[i]) && products[i]) {
      openGearShopProduct(products[i]);
      return;
    }
  }
});

ClientEvents.tick(() => {
  var mc = GearShopMinecraft.getInstance();
  if (gearShopSuppressPauseScreen) {
    if (mc.screen) {
      mc.setScreen(null);
      if (mc.mouseHandler) {
        if (gearShopResumeOverlay) mc.mouseHandler.releaseMouse();
        else mc.mouseHandler.grabMouse();
      }
    } else {
      gearShopSuppressPauseScreen = false;
    }
  }

  if (!gearShopOpen) return;
  if (!mc.player) {
    gearShopOpen = false;
    gearShopSelectedProduct = null;
    return;
  }

  if (mc.screen) {
    mc.setScreen(null);
    if (mc.mouseHandler) mc.mouseHandler.releaseMouse();
  }

  var keys = mc.options;
  keys.keyUp.setDown(false);
  keys.keyDown.setDown(false);
  keys.keyLeft.setDown(false);
  keys.keyRight.setDown(false);
  keys.keyJump.setDown(false);
  keys.keyShift.setDown(false);
  keys.keySprint.setDown(false);
  keys.keyAttack.setDown(false);
  keys.keyUse.setDown(false);
  mc.player.inventory.selected = gearShopSavedHotbar;

  if (gearShopToastTicks > 0) gearShopToastTicks--;
});

ClientEvents.loggedOut(() => {
  if (gearShopOpen) closeGearShop();
  gearShopBalance = 0;
  gearShopToast = '';
  gearShopToastTicks = 0;
});
})();
