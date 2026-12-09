#!/usr/bin/env bash
# 把 patches/v1.4.1-for-main.patch 合入 main 并推送。
#
# 用法：  bash scripts/apply-1.4.1.sh
#
# 说明：
#   - 本脚本只做「合入 + 推送」，不会发版。
#     GitHub Actions 仅在提交信息以「打包：」开头（或手动 Run workflow）时才打包发版，
#     补丁的提交信息是「新增：1.4.1 版本…」，因此推送后不会自动产生 Release。
#   - 需要你有 main 的推送权限，且本地工作区干净。

set -euo pipefail

PATCH="patches/v1.4.1-for-main.patch"
ORIGINAL_BRANCH="$(git rev-parse --abbrev-ref HEAD)"

info()  { printf '\033[1;34m[1.4.1]\033[0m %s\n' "$*"; }
fail()  { printf '\033[1;31m[错误]\033[0m %s\n' "$*" >&2; exit 1; }

# --- 前置检查 ---------------------------------------------------------------
[ -f "$PATCH" ] || fail "找不到补丁文件 $PATCH（请在仓库根目录执行）"

GIT_AUTHOR_NAME="$(git config user.name || true)"
GIT_AUTHOR_EMAIL="$(git config user.email || true)"
if [ -z "$GIT_AUTHOR_NAME" ] || [ -z "$GIT_AUTHOR_EMAIL" ]; then
  fail "未配置 git 身份，请先执行：
    git config --global user.name  \"你的名字\"
    git config --global user.email \"你的邮箱\""
fi

if [ -n "$(git status --porcelain)" ]; then
  fail "工作区有未提交的改动，请先提交或 stash 后再运行：
$(git status --short)"
fi

info "当前分支：$ORIGINAL_BRANCH"
info "拉取最新 main ..."
git fetch origin main
git checkout main
git pull --ff-only origin main

if git log --oneline -1 | grep -q "1\.4\.1"; then
  fail "main 看起来已经包含 1.4.1 提交，无需重复应用。"
fi

# --- 应用补丁 ---------------------------------------------------------------
info "应用补丁 $PATCH ..."
if ! git am "$PATCH"; then
  git am --abort 2>/dev/null || true
  fail "补丁应用失败（可能有冲突）。main 已回退到应用前状态，请手动处理。"
fi

# --- 结果核对 ---------------------------------------------------------------
info "核对结果 ..."
node -e '
const fs = require("fs");
const pack = JSON.parse(fs.readFileSync("source/pack.json", "utf8"));
const man  = JSON.parse(fs.readFileSync("source/mods.manifest.json", "utf8"));
if (pack.versionId !== "1.4.1") throw new Error("versionId 不是 1.4.1：" + pack.versionId);
if (man.mods.length !== pack.modCount)
  throw new Error(`模组数 ${man.mods.length} 与 pack.modCount ${pack.modCount} 不一致`);
const pending = man.mods.filter(m => !m.sha1).length;
console.log(`  版本        ${pack.versionId}`);
console.log(`  模组数      ${man.mods.length}`);
console.log(`  待解析 sha1 ${pending} 个（打包时自动从 Modrinth 解析）`);
'

# --- 推送 -------------------------------------------------------------------
info "推送到 origin/main ..."
git push origin main

info "完成。"
cat <<'EOF'

──────────────────────────────────────────────
下一步：发版（二选一）

  · 手动触发：GitHub → Actions → Build & Release Modpack → Run workflow
  · 或推一个以「打包：」开头的提交，例如：
        git commit --allow-empty -m "打包：发布 v1.4.1"
        git push origin main

工作流会自动打包 .mrpack 与 server.zip，并创建 v1.4.1 Release。
──────────────────────────────────────────────
EOF
