#!/usr/bin/env bash
# 编译「重生之搞机之王 · 兼容补丁」：只需要 JDK 21 和 curl，不用 Gradle
# 用法：bash compat-mod/build.sh   产物：source/bundled/cszw_compat-<版本>.jar
set -euo pipefail
cd "$(dirname "$0")"
VER=1.0.1
LIB=.libs; mkdir -p "$LIB"
get() { [ -s "$LIB/$2" ] || curl -sfL -o "$LIB/$2" "$1"; }
get https://maven.fabricmc.net/net/fabricmc/sponge-mixin/0.16.4+mixin.0.8.7/sponge-mixin-0.16.4+mixin.0.8.7.jar sponge-mixin.jar
get https://maven.neoforged.net/releases/net/neoforged/fancymodloader/loader/4.0.45/loader-4.0.45.jar fml-loader.jar
get https://repo1.maven.org/maven2/io/github/llamalad7/mixinextras-common/0.5.5/mixinextras-common-0.5.5.jar mixinextras.jar
get https://repo1.maven.org/maven2/org/lwjgl/lwjgl/3.3.3/lwjgl-3.3.3.jar lwjgl.jar
get https://repo1.maven.org/maven2/org/lwjgl/lwjgl-opengl/3.3.3/lwjgl-opengl-3.3.3.jar lwjgl-opengl.jar
get https://repo1.maven.org/maven2/org/slf4j/slf4j-api/2.0.9/slf4j-api-2.0.9.jar slf4j-api.jar
get https://repo1.maven.org/maven2/org/ow2/asm/asm-tree/9.7/asm-tree-9.7.jar asm-tree.jar
get https://repo1.maven.org/maven2/org/ow2/asm/asm/9.7/asm-9.7.jar asm.jar
CP=$(ls $LIB/*.jar | tr '\n' ':')
rm -rf out && mkdir -p out
"${JAVAC:-javac}" --release 21 -encoding UTF-8 -nowarn -proc:none -cp "$CP" -d out $(find src/main/java -name '*.java')
cp -r src/main/resources/. out/
mkdir -p ../source/bundled
rm -f ../source/bundled/cszw_compat-*.jar
# 固定时间戳，保证同样的源码打出同样的 jar（SHA1 不变）
find out -exec touch -h -d '2026-01-01 00:00:00' {} +
(cd out && { echo META-INF/MANIFEST.MF; find . -type f ! -path ./META-INF/MANIFEST.MF | sed "s|^\./||" | LC_ALL=C sort; } | zip -X -q -9 "../../source/bundled/cszw_compat-$VER.jar" -@)
rm -rf out
sha1sum ../source/bundled/cszw_compat-$VER.jar
