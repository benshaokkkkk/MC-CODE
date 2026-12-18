// 把 Modrinth 模组的版本号/文件名/URL/SHA1/大小固化进 source/mods.manifest.json
// 目的：发版内容可复现，不会因为上游更新而悄悄变化
// 用法：node scripts/pin-versions.mjs
//       加 --dry 只打印不写入

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'source', 'mods.manifest.json');
const DRY = process.argv.includes('--dry');
const GAME_VERSION = '1.21.1';
const LOADER = 'neoforge';

function needsPin(mod) {
  if (mod.source !== 'modrinth') return false;
  return !mod.url || !mod.sha1 || !mod.size || !mod.version;
}

async function fetchVersions(project) {
  const url =
    `https://api.modrinth.com/v2/project/${encodeURIComponent(project)}/version` +
    `?game_versions=${encodeURIComponent(JSON.stringify([GAME_VERSION]))}` +
    `&loaders=${encodeURIComponent(JSON.stringify([LOADER]))}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'MC-CODE-PackBuilder/1.0 (modpack build)' },
  });
  if (!res.ok) throw new Error(`Modrinth API HTTP ${res.status} for ${project}`);
  return res.json();
}

async function pinOne(mod) {
  const project = mod.project || mod.slug;
  if (!project) throw new Error(`${mod.originalName} 缺少 project/slug`);

  const versions = await fetchVersions(project);
  if (!versions.length) {
    throw new Error(`${project} 在 ${GAME_VERSION}+${LOADER} 下没有任何版本`);
  }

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
    throw new Error(`${project} 找不到版本 "${mod.version}"，可用版本: ${avail}`);
  }

  const file =
    match.files.find((f) => f.primary) ||
    match.files.find((f) => f.filename === mod.originalName) ||
    match.files[0];

  if (!file.hashes || !file.hashes.sha1) {
    throw new Error(`${project} ${match.version_number} 的 file 缺少 sha1`);
  }

  const next = {
    ...mod,
    // 记录原始登记名，供纯客户端模组判定使用（该判定读 manifestName 优先）
    manifestName: mod.manifestName || mod.originalName,
    // 真实文件名以 Modrinth 为准
    originalName: file.filename,
    file: `mods/${file.filename}`,
    version: match.version_number,
    url: file.url,
    sha1: file.hashes.sha1.toLowerCase(),
    size: file.size,
  };

  const changed =
    next.version !== mod.version ||
    next.url !== mod.url ||
    next.sha1 !== mod.sha1 ||
    next.size !== mod.size ||
    next.originalName !== mod.originalName;

  return { next, changed, match, file };
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const targets = manifest.mods.filter(needsPin);

  if (!targets.length) {
    console.log('所有 Modrinth 模组均已固化，无需变更。');
    return;
  }

  console.log(`待固化 ${targets.length} 个模组\n`);

  let changedCount = 0;
  for (const mod of targets) {
    const idx = manifest.mods.indexOf(mod);
    const { next, changed } = await pinOne(mod);
    console.log(
      `[pin] ${mod.project.padEnd(10)} ${changed ? '已更新' : '无变化'}  ` +
        `version=${next.version}  ${next.originalName}`
    );
    if (changed) {
      manifest.mods[idx] = next;
      changedCount++;
    }
  }

  console.log(`\n共 ${changedCount} 个条目有变更`);

  if (DRY) {
    console.log('\n--dry 模式，未写入文件');
    return;
  }
  if (changedCount === 0) {
    console.log('无需写入。');
    return;
  }

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );
  console.log(`已写入 ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error('固化失败:', err.message);
  process.exit(1);
});
