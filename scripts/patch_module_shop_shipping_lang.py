#!/usr/bin/env python3
"""Apply pack-specific Chinese labels to the bundled Module-Shop jar.

Module-Shop 1.9.1's upgrade confirmation hard-codes 星币 even though this pack names
its wallet 齿轮币. Keep these resource-only overrides reproducible after updating the jar.
"""
from __future__ import annotations

import json
import os
import tempfile
import zipfile
from pathlib import Path

JAR = Path(__file__).resolve().parents[1] / "source/bundled/Module-Shop-1.9.1-for-NeoForge-1.21.1.jar"
LANG_ENTRY = "assets/module_shop/lang/zh_cn.json"
OVERRIDES = {
    "tab.module_shop.daily": "出售架",
    "tab.module_shop.buyback": "高价收购",
    "favorite.module_shop.daily_shop": "出售架",
    "favorite.module_shop.daily_buyback": "高价收购",
    "tab.module_shop.shipping": "随身出货箱",
    "gui.module_shop.shipping.title": "随身出货箱 Lv.%s（%s 格）",
    "gui.module_shop.shipping.level": "随身出货箱等级 %s / %s · 槽位 %s 格",
    "gui.module_shop.shipping.open": "打开随身出货箱",
    "gui.module_shop.shipping.upgrade_cost": "升级（%s）",
    "msg.module_shop.shipping_upgraded": "随身出货箱升级到 Lv.%s（%s 格），花费 %s 齿轮币",
    "msg.module_shop.shipping_upgraded_spec": "随身出货箱已升级至 Lv.%s（%s 格），花费 %s",
    "gui.module_shop.v2.shipping.level": "随身出货箱等级",
    "gui.module_shop.v2.shipping.hint": "下表是随身出货箱能收的物品；放物品请点「打开随身出货箱」（点任意一行也可以）",
}


def main() -> None:
    with zipfile.ZipFile(JAR, "r") as source:
        entries = [(info, source.read(info.filename)) for info in source.infolist()]
    updated = False
    output: list[tuple[zipfile.ZipInfo, bytes]] = []
    for info, content in entries:
        if info.filename == LANG_ENTRY:
            translations = json.loads(content.decode("utf-8"))
            missing = OVERRIDES.keys() - translations.keys()
            if missing:
                raise SystemExit(f"Unexpected Module-Shop lang file; missing keys: {sorted(missing)}")
            translations.update(OVERRIDES)
            content = (json.dumps(translations, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            updated = True
        output.append((info, content))
    if not updated:
        raise SystemExit(f"Language file not found in {JAR}")

    fd, temporary = tempfile.mkstemp(dir=JAR.parent, suffix=".jar")
    os.close(fd)
    try:
        with zipfile.ZipFile(temporary, "w") as target:
            for info, content in output:
                target.writestr(info, content)
        os.replace(temporary, JAR)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


if __name__ == "__main__":
    main()
