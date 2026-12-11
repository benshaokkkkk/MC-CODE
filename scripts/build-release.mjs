import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'source');
const WORK_DIR = path.join(ROOT, 'work');
const DIST_DIR = path.join(ROOT, 'dist');
const MODS_CACHE = path.join(WORK_DIR, 'mods_cache');

const CLIENT_ONLY_RE = /^(iris|sodium|entityculling|ImmediatelyFast|colorwheel|Searchables|IMBlocker|Controlling|MouseTweaks|NeoForgeGGTU|reflex-neoforge|cszw_compat)-/i;

// 清单里可以用 side 字段标记：side: "client" 仅客户端（不进服务器版），side: "server" 仅服务器（不进 mrpack）
function isClientOnly(mod) {
  return mod.side === 'client' || CLIENT_ONLY_RE.test(mod.manifestName || mod.originalName);
}
function isServerOnly(mod) {
  return mod.side === 'server';
}
// 文件所在目录：mods / resourcepacks / shaderpacks（bundled 一律放 mods）
function targetDir(mod) {
  if (mod.source === 'bundled') return 'mods';
  const dir = path.posix.dirname(mod.file || '');
  return ['mods', 'resourcepacks', 'shaderpacks'].includes(dir) ? dir : 'mods';
}
function isModFile(mod) {
  return targetDir(mod) === 'mods';
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  ensureDir(dst);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function hashFile(filePath, algo) {
  return crypto.createHash(algo).update(fs.readFileSync(filePath)).digest('hex');
}

// ---------------------------------------------------------------------------
// Modrinth 版本解析：清单里的 sha1 / size / url 可以留空（或在 slug 指向的
// 项目里按 version 自动定位），打包时统一从 Modrinth API 解析并回填，
// 避免手写 download URL 出错（尤其是带 "+" 的文件名）。
// ---------------------------------------------------------------------------
async function resolveModrinth(mod) {
  const needs = !mod.url || !mod.sha1 || !mod.size;
  if (!needs) return mod;

  const project = mod.project || mod.slug;
  if (!project) {
    throw new Error(`mod ${mod.originalName} 缺少 project/slug，无法自动解析`);
  }

  const res = await fetch(
    `https://api.modrinth.com/v2/project/${encodeURIComponent(project)}/version` +
      `?game_versions=${encodeURIComponent('["1.21.1"]')}` +
      `&loaders=${encodeURIComponent('["neoforge"]')}`,
    { headers: { 'User-Agent': 'MC-CODE-PackBuilder/1.0 (modpack build)' } }
  );
  if (!res.ok) throw new Error(`Modrinth API HTTP ${res.status} for ${project}`);
  const versions = await res.json();
  if (!versions.length) {
    throw new Error(`${project} 在 1.21.1 + NeoForge 下没有任何版本`);
  }

  // version 留空 = 取该版本线最新 release；否则按版本号精确匹配
  let match;
  if (!mod.version) {
    match =
      versions.find((v) => v.version_type === 'release') ||
      versions.find((v) => v.featured) ||
      versions[0];
  } else {
    match =
      versions.find((v) => v.version_number === mod.version) ||
      versions.find((v) => v.files.some((f) => f.filename === mod.originalName));
  }
  if (!match) {
    const avail = versions.map((v) => v.version_number).join(', ');
    throw new Error(
      `${project} 找不到版本 "${mod.version}"，可用版本: ${avail}`
    );
  }

  const file =
    match.files.find((f) => f.primary) ||
    match.files.find((f) => f.filename === mod.originalName) ||
    match.files[0];

  console.log(
    `[resolve] ${project} -> ${match.version_number} / ${file.filename}`
  );
  return {
    ...mod,
    // 清单中登记的原始文件名（用于客户端模组判定等逻辑），保持不被覆盖
    manifestName: mod.originalName,
    // 真实文件名可能与清单里写的不一致，以 Modrinth 为准
    originalName: file.filename,
    file: `${targetDir(mod)}/${file.filename}`,
    version: match.version_number,
    url: file.url,
    sha1: (file.hashes && file.hashes.sha1 ? file.hashes.sha1 : '').toLowerCase(),
    size: file.size,
  };
}

async function resolveAllMods(mods) {
  const out = new Array(mods.length);
  let cursor = 0;
  async function worker() {
    while (cursor < mods.length) {
      const i = cursor++;
      out[i] = mods[i].source === 'modrinth' ? await resolveModrinth(mods[i]) : mods[i];
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => worker()));
  return out;
}

async function downloadMod(mod) {
  // 整合包自带的模组（source/bundled/）：直接用仓库里的文件
  if (mod.source === 'bundled') {
    const local = path.join(SOURCE_DIR, mod.file);
    if (!fs.existsSync(local)) throw new Error(`缺少自带模组 ${local}`);
    if (mod.sha1 && hashFile(local, 'sha1') !== mod.sha1.toLowerCase()) {
      throw new Error(`自带模组 SHA1 不一致：${mod.originalName}，请重新运行 compat-mod/build.sh 并更新清单`);
    }
    return local;
  }
  const outPath = path.join(MODS_CACHE, mod.originalName);
  if (fs.existsSync(outPath) && hashFile(outPath, 'sha1') === mod.sha1.toLowerCase()) {
    return outPath;
  }
  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(mod.url, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MC-CODE-PackBuilder/1.0)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${mod.url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const sha1 = crypto.createHash('sha1').update(buf).digest('hex');
      if (mod.sha1 && sha1 !== mod.sha1.toLowerCase()) {
        throw new Error(`SHA1 mismatch for ${mod.originalName}: got ${sha1}, expected ${mod.sha1}`);
      }
      fs.writeFileSync(outPath, buf);
      return outPath;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw lastErr;
}

async function downloadAllMods(mods) {
  ensureDir(MODS_CACHE);
  const results = new Array(mods.length);
  let cursor = 0;
  async function worker() {
    while (cursor < mods.length) {
      const idx = cursor++;
      const mod = mods[idx];
      const filePath = await downloadMod(mod);
      const buf = fs.readFileSync(filePath);
      results[idx] = {
        mod,
        filePath,
        sha1: crypto.createHash('sha1').update(buf).digest('hex'),
        sha512: crypto.createHash('sha512').update(buf).digest('hex'),
        size: buf.length,
      };
      console.log(`[${idx + 1}/${mods.length}] Verified ${mod.originalName} (${buf.length} bytes)`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  return results;
}

async function downloadFile(url, outPath) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  fs.writeFileSync(outPath, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  fs.rmSync(WORK_DIR, { recursive: true, force: true });
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(WORK_DIR);
  ensureDir(DIST_DIR);

  const pack = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, 'pack.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, 'mods.manifest.json'), 'utf8'));
  const version = pack.versionId;
  const mcVer = pack.dependencies.minecraft;
  const nfVer = pack.dependencies.neoforge;

  console.log(`Building ${pack.name} v${version} (MC ${mcVer}, NeoForge ${nfVer}, ${manifest.mods.length} mods)...`);

  manifest.mods = await resolveAllMods(manifest.mods);
  const modTotal = manifest.mods.filter(isModFile).length;
  const resourcepackTotal = manifest.mods.filter((m) => targetDir(m) === 'resourcepacks').length;
  const serverOnlyCount = manifest.mods.filter(isServerOnly).length;
  const downloaded = await downloadAllMods(manifest.mods);

  // 1. Build .mrpack
  const mrpackRoot = path.join(WORK_DIR, 'mrpack');
  const overridesDir = path.join(mrpackRoot, 'overrides');
  ensureDir(overridesDir);

  for (const sub of ['PCL', 'config', 'kubejs', 'shaderpacks']) {
    copyDir(path.join(SOURCE_DIR, sub), path.join(overridesDir, sub));
  }
  if (fs.existsSync(path.join(SOURCE_DIR, 'options.txt'))) {
    fs.copyFileSync(path.join(SOURCE_DIR, 'options.txt'), path.join(overridesDir, 'options.txt'));
  }

  const indexFiles = [];
  for (const item of downloaded) {
    if (isServerOnly(item.mod)) continue;
    if (item.mod.source === 'bundled') {
      ensureDir(path.join(overridesDir, 'mods'));
      fs.copyFileSync(item.filePath, path.join(overridesDir, 'mods', item.mod.originalName));
    } else {
      indexFiles.push({
        path: `${targetDir(item.mod)}/${item.mod.originalName}`,
        hashes: {
          sha1: item.sha1,
          sha512: item.sha512,
        },
        downloads: [item.mod.url],
        fileSize: item.size,
      });
    }
  }

  const modrinthIndex = {
    formatVersion: 1,
    game: 'minecraft',
    versionId: version,
    name: pack.name,
    summary: `${pack.summary} · ${version} 正式版`,
    files: indexFiles,
    dependencies: pack.dependencies,
  };
  fs.writeFileSync(path.join(mrpackRoot, 'modrinth.index.json'), JSON.stringify(modrinthIndex, null, 2));

  const mrpackName = `chongsheng-gaoji-zhiwang-${version}.mrpack`;
  const mrpackPath = path.join(DIST_DIR, mrpackName);
  execFileSync('zip', ['-r', '-9', mrpackPath, 'modrinth.index.json', 'overrides'], { cwd: mrpackRoot, stdio: 'inherit' });

  // 2. Build server.zip
  const serverFolderName = `chongsheng-gaoji-zhiwang-${version}-server`;
  const serverParent = path.join(WORK_DIR, 'server');
  const serverDir = path.join(serverParent, serverFolderName);
  ensureDir(serverDir);

  const installerPath = path.join(WORK_DIR, `neoforge-${nfVer}-installer.jar`);
  const installerUrl = `https://maven.neoforged.net/releases/net/neoforged/neoforge/${nfVer}/neoforge-${nfVer}-installer.jar`;
  console.log(`Downloading NeoForge installer: ${installerUrl}`);
  await downloadFile(installerUrl, installerPath);

  console.log('Installing NeoForge dedicated server...');
  execFileSync('java', ['-jar', installerPath, '--installServer', serverDir], { stdio: 'inherit' });

  // Clean installer leftovers & overwrite scripts/configs
  for (const name of fs.readdirSync(serverDir)) {
    if (name.endsWith('.log') || name.startsWith('neoforge-')) {
      fs.rmSync(path.join(serverDir, name), { force: true });
    }
  }

  const serverModsDir = path.join(serverDir, 'mods');
  ensureDir(serverModsDir);
  let serverModCount = 0;
  let clientOnlyCount = 0;
  const clientOnlyNames = [];
  for (const item of downloaded) {
    if (!isModFile(item.mod)) continue;
    if (isClientOnly(item.mod)) { clientOnlyCount++; clientOnlyNames.push(item.mod.name); continue; }
    fs.copyFileSync(item.filePath, path.join(serverModsDir, item.mod.originalName));
    serverModCount++;
  }

  copyDir(path.join(SOURCE_DIR, 'config'), path.join(serverDir, 'config'));
  copyDir(path.join(SOURCE_DIR, 'kubejs'), path.join(serverDir, 'kubejs'));

  fs.writeFileSync(
    path.join(serverDir, 'eula.txt'),
    [
      '# By setting eula=true you agree to the Minecraft EULA: https://aka.ms/MinecraftEULA',
      '# 开服即表示你同意 Minecraft 最终用户许可协议（EULA）：https://aka.ms/MinecraftEULA',
      'eula=true',
      '',
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(serverDir, 'user_jvm_args.txt'),
    [
      '# Xmx = max memory, Xms = initial memory. Recommended: 6G+ (8G for 4+ players)',
      '# 内存设置：-Xmx 为最大内存，-Xms 为初始内存。建议 6G 起，4 人以上可改 8G',
      '-Xmx6G',
      '-Xms3G',
      '',
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(serverDir, 'run.bat'),
    [
      '@echo off',
      'REM Forge requires a configured set of both JVM and program arguments.',
      'REM Add custom JVM arguments to the user_jvm_args.txt',
      'REM Add custom program arguments {such as nogui} to this file in the next line before the %* or',
      'REM  pass them to this script directly',
      `java @user_jvm_args.txt @libraries/net/neoforged/neoforge/${nfVer}/win_args.txt nogui %*`,
      'pause',
      '',
    ].join('\r\n')
  );

  const runShPath = path.join(serverDir, 'run.sh');
  fs.writeFileSync(
    runShPath,
    [
      '#!/usr/bin/env sh',
      '# Forge requires a configured set of both JVM and program arguments.',
      '# Add custom JVM arguments to the user_jvm_args.txt',
      '# Add custom program arguments {such as nogui} to this file in the next line before the "$@" or',
      '#  pass them to this script directly',
      `java @user_jvm_args.txt @libraries/net/neoforged/neoforge/${nfVer}/unix_args.txt nogui "$@"`,
      '',
    ].join('\n')
  );
  fs.chmodSync(runShPath, 0o755);

  fs.writeFileSync(
    path.join(serverDir, 'server.properties'),
    [
      '#Minecraft server properties',
      `#Chongsheng Gaoji Zhiwang ${version} server - NeoForge ${nfVer}`,
      `motd=\\u91cd\\u751f\\u4e4b\\u641e\\u673a\\u4e4b\\u738b ${version} \\u00b7 \\u673a\\u68b0\\u52a8\\u529b Create 6.0.10`,
      'server-port=25565',
      'online-mode=true',
      'difficulty=normal',
      'gamemode=survival',
      'max-players=10',
      'view-distance=8',
      'simulation-distance=6',
      'spawn-protection=0',
      'allow-flight=true',
      'enable-command-block=false',
      'level-name=world',
      'level-type=minecraft\\:normal',
      'generate-structures=true',
      'pvp=true',
      'white-list=false',
      'enforce-secure-profile=true',
      'sync-chunk-writes=true',
      'max-tick-time=-1',
      '',
    ].join('\n')
  );

  const guideText = [
    `重生之搞机之王 ${version} · 服务器版 开服说明`,
    '==========================================',
    '',
    '【包含内容】',
    `- NeoForge ${nfVer} 服务端（已预装，libraries/ 齐全，开服无需联网下载）`,
    `- ${serverModCount} 个服务端模组（客户端 ${modTotal} 个中剔除 ${clientOnlyCount} 个纯客户端模组，${serverOnlyCount} 个仅服务器的优化模组只在这里）`,
    `  剔除的客户端模组：${clientOnlyNames.join('、')}`,
    `- 与客户端 ${version} 一致的 config/ 与 kubejs/`,
    '',
    '【环境要求】',
    '- Java 21（必须是 21，推荐 Adoptium Temurin 21 / Microsoft OpenJDK 21）',
    '- 内存：默认分配 6G（user_jvm_args.txt 中修改 -Xmx），模组较多，不建议低于 6G',
    '',
    '【开服步骤】',
    '1. 解压到任意英文路径（路径不要带中文和空格最稳）',
    '2. Windows：双击 run.bat',
    '   Linux / macOS：终端执行  ./run.sh   （如无权限先 chmod +x run.sh）',
    '3. 看到 Done (xx s)! 即开服成功，默认端口 25565',
    '4. 控制台输入 stop 安全关服（直接关窗口可能丢失存档进度）',
    '',
    '【玩家进服】',
    `- 玩家客户端须安装「${mrpackName}」（同一版本，拖进 PCL2 / HMCL 即可）`,
    '- 多人游戏 → 添加服务器 → 地址填 服务器IP:25565',
    '',
    '【常用修改】',
    '- 正版验证：server.properties 中 online-mode=true（默认，需正版账号）。',
    '  如果朋友们用离线 / 第三方登录进不来，可改为 online-mode=false',
    '  （注意：关闭后任何人可冒名进入，建议同时开启白名单 white-list=true）',
    '- 加管理员：控制台输入  op 玩家名',
    '- 内存：编辑 user_jvm_args.txt 中的 -Xmx6G / -Xms3G',
    '- 语音聊天：简单语音聊天需要放行 UDP 24454 端口（云服务器记得在安全组里开）',
    '',
    '【说明】',
    '- 开服即表示同意 Minecraft EULA（https://aka.ms/MinecraftEULA），eula.txt 已预设为 true',
    '- KubeJS 网页服务默认关闭（安全加固）',
    '- 作者 benshaokkkkk · 网站 wecccFK',
    '- 官网 https://wecccfk.github.io（大陆镜像 https://mc.web-tools.top）',
    '- 问题反馈 / AI 助手「大鹏鸟」：https://chat.web-tools.top',
    '',
  ].join('\r\n');
  fs.writeFileSync(path.join(serverDir, '开服说明.txt'), '\uFEFF' + guideText, 'utf8');

  const serverZipName = `chongsheng-gaoji-zhiwang-${version}-server.zip`;
  const serverZipPath = path.join(DIST_DIR, serverZipName);
  execFileSync('zip', ['-r', '-9', serverZipPath, serverFolderName], { cwd: serverParent, stdio: 'inherit' });

  const mrpackSha1 = hashFile(mrpackPath, 'sha1');
  const serverSha1 = hashFile(serverZipPath, 'sha1');

  // ---- Release 说明：优先读取 source/changelog/<version>.md ----
  const changelogPath = path.join(SOURCE_DIR, 'changelog', `${version}.md`);
  if (fs.existsSync(changelogPath)) {
    const body = fs.readFileSync(changelogPath, 'utf8').trim();
    const notes = [
      body,
      '',
      `- 模组总数 ${modTotal}（${pack.modrinthMods} 个 Modrinth + ${pack.curseforgeMods} 个 CurseForge 直链 + ${pack.githubMods || 0} 个 GitHub Releases 直链${pack.bundledMods ? ` + ${pack.bundledMods} 个整合包自带` : ''}）${resourcepackTotal ? `，另含 ${resourcepackTotal} 个材质包` : ''}，安装时自动下载`,
      `- 服务器版 ${serverZipName}：NeoForge ${nfVer} + ${serverModCount} 个服务端模组（剔除 ${clientOnlyCount} 个纯客户端模组），解压后运行 run.bat / run.sh 开服，需 Java 21，默认 6G 内存`,
      `- 依赖：Minecraft ${mcVer} + NeoForge ${nfVer}`,
      `- SHA1：\`${mrpackSha1}\``,
      `- 服务器版 SHA1：\`${serverSha1}\``,
      '',
    ].join('\n');
    fs.writeFileSync(path.join(DIST_DIR, 'release-notes.md'), notes, 'utf8');
  } else {
    console.warn(`[warn] 缺少 ${changelogPath}，使用通用说明`);
    const notes = [
      `重生之搞机之王 v${version} 正式版`,
      '',
      `- 模组总数 ${modTotal}（${pack.modrinthMods} 个 Modrinth + ${pack.curseforgeMods} 个 CurseForge 直链 + ${pack.githubMods || 0} 个 GitHub Releases 直链${pack.bundledMods ? ` + ${pack.bundledMods} 个整合包自带` : ''}）${resourcepackTotal ? `，另含 ${resourcepackTotal} 个材质包` : ''}，安装时自动下载`,
      `- 服务器版 ${serverZipName}：NeoForge ${nfVer} + ${serverModCount} 个服务端模组（剔除 ${clientOnlyCount} 个纯客户端模组），解压后运行 run.bat / run.sh 开服，需 Java 21，默认 6G 内存`,
      `- 依赖：Minecraft ${mcVer} + NeoForge ${nfVer}`,
      `- SHA1：\`${mrpackSha1}\``,
      `- 服务器版 SHA1：\`${serverSha1}\``,
      '',
    ].join('\n');
    fs.writeFileSync(path.join(DIST_DIR, 'release-notes.md'), notes, 'utf8');
  }

  console.log(`Built ${mrpackName} (SHA1: ${mrpackSha1})`);
  console.log(`Built ${serverZipName} (SHA1: ${serverSha1}, ${serverModCount} server mods)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
