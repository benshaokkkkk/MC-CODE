// 齿轮币交易：按键注册必须位于 STARTUP 类型脚本；按键处理逻辑在 client_scripts/gear_coin_trade.js。
if (Platform.isClientEnvironment()) {
  KeyBindEvents.registry(event => {
    event.register('gear_shop', 'KEY_V').inGame();
  });
}
