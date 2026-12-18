// 审计 KubeJS 汉化补丁：把模组 jar 里的 en_us.json 与本地 zh_cn 补丁比对
// 找出「模组有、但译文缺」的 key，输出报告。不修改任何文件。
// 用法：node scripts/audit-i18n.mjs

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'source', 'mods.manifest.json');
const ASSETS_DIR = path.join(ROOT, 'source', 'kubejs', 'assets');
const REPORT_PATH = path.join(ROOT, 'i18n-audit.md');

const GAME_VERSION = '1.21.1';
const LOADER = 'neoforge';

// 需要审计的模组：project id -> KubeJS assets 命名空间
const TARGETS = {
  v17FatAc: 'kaleidoscope_cookery',
  r9RZvhiJ: 'kaleidoscope_tavern',
  '7KEJ7Rz9': 'kaleidoscope_cookery_automation',
  ZjAeukl9: 'creategearsandtavern',
  owUiXPam: 'creeperfirework',
  // Xaero 系列：汉化补丁的主要交付物
  '1bokaNcj': 'xaerominimap',
  NcUtCpym: 'xaeroworldmap',
  // XaeroLib 不在 manifest 中（作为内嵌库随小地图分发），单独处理
  '@nested:1bokaNcj:xaerolib': 'xaerolib',
};

function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function api(pathname) {
  const res = await fetch(`https://api.modrinth.com/v2${pathname}`, {
    headers: { 'User-Agent': 'MC-CODE-PackBuilder/1.0 (i18n audit)' },
  });
  if (!res.ok) throw new Error(`Modrinth API HTTP ${res.status} for ${pathname}`);
  return res.json();
}

async function downloadTo(url, outPath) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'MC-CODE-PackBuilder/1.0 (i18n audit)' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`下载失败 HTTP ${res.status}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

// 从 jar 里取出指定语言的 json
function extractLangFromJar(jarPath, langName) {
  let out;
  try {
    out = execFileSync('unzip', ['-p', jarPath, `assets/*/lang/${langName}.json`], {
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
  const text = out.toString('utf8').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // 一个 jar 里可能匹配到多个文件，取第一个完整 JSON
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1) return null;
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    } catch {
      return null;
    }
  }
}

// 从宿主 jar 的 META-INF/jars/ 里找出内嵌库 jar 并取出 lang
function extractNestedLang(hostJarPath, langName) {
  let listOut;
  try {
    listOut = execFileSync('unzip', ['-Z1', hostJarPath], {
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).toString('utf8');
  } catch {
    return null;
  }
  const nested = listOut
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^META-INF\/jars\/.+\.jar$/i.test(l));
  if (!nested.length) return null;

  const tmpNested = fs.mkdtempSync(path.join(os.tmpdir(), 'nested-'));
  try {
    for (const entry of nested) {
      const outName = path.join(tmpNested, path.basename(entry));
      try {
        const buf = execFileSync('unzip', ['-p', hostJarPath, entry], {
          maxBuffer: 128 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        fs.writeFileSync(outName, buf);
        const lang = extractLangFromJar(outName, langName);
        if (lang && Object.keys(lang).length > 5) return lang;
      } catch {
        /* 继续找下一个 */
      }
    }
    return null;
  } finally {
    fs.rmSync(tmpNested, { recursive: true, force: true });
  }
}

async function auditOne(project, namespace, tmpDir) {
  const nestedMatch = /^@nested:([^:]+):(.+)$/.exec(project);
  const hostProject = nestedMatch ? nestedMatch[1] : project;
  const nestedKey = nestedMatch ? nestedMatch[2] : null;

  const versions = await api(
    `/project/${hostProject}/version?game_versions=${encodeURIComponent(
      JSON.stringify([GAME_VERSION])
    )}&loaders=${encodeURIComponent(JSON.stringify([LOADER]))}`
  );
  if (!versions.length) {
    return { project, namespace, ok: false, reason: '没有可用版本' };
  }
  const match =
    versions.find((v) => v.version_type === 'release') ||
    versions.find((v) => v.featured) ||
    versions[0];
  const file = match.files.find((f) => f.primary) || match.files[0];

  const jarPath = path.join(tmpDir, file.filename);
  await downloadTo(file.url, jarPath);

  const en = nestedKey
    ? extractNestedLang(jarPath, 'en_us')
    : extractLangFromJar(jarPath, 'en_us');
  if (!en) {
    return {
      project,
      namespace,
      ok: false,
      version: match.version_number,
      reason: 'jar 内没有 en_us.json',
    };
  }

  const zhPath = path.join(ASSETS_DIR, namespace, 'lang', 'zh_cn.json');
  const zh = fs.existsSync(zhPath) ? readJSON(zhPath) : {};

  // 模组自带的中文（若 jar 内已有 zh_cn）也算覆盖
  const jarZh = (nestedKey
    ? extractNestedLang(jarPath, 'zh_cn')
    : extractLangFromJar(jarPath, 'zh_cn')) || {};

  const allKeys = Object.keys(en);
  const covered = new Set([...Object.keys(zh), ...Object.keys(jarZh)]);
  const missing = allKeys.filter((k) => !covered.has(k));

  return {
    project,
    namespace,
    ok: true,
    version: match.version_number,
    total: allKeys.length,
    patchCount: Object.keys(zh).length,
    jarZhCount: Object.keys(jarZh).length,
    missing,
  };
}

async function main() {
  const manifest = readJSON(MANIFEST_PATH);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-audit-'));
  const lines = ['# 汉化覆盖审计', ''];

  for (const [project, namespace] of Object.entries(TARGETS)) {
    const mod = manifest.mods.find((m) => m.project === project);
    const label = mod ? mod.name : namespace;
    try {
      const r = await auditOne(project, namespace, tmpDir);
      if (!r.ok) {
        lines.push(`## ${label} (${namespace})`);
        lines.push(`- 跳过：${r.reason}`);
        lines.push('');
        continue;
      }
      const pct = r.total ? (((r.total - r.missing.length) / r.total) * 100).toFixed(1) : '0';
      lines.push(`## ${label} (${namespace})`);
      lines.push(`- 版本：${r.version}`);
      lines.push(`- en_us 总条目：${r.total}`);
      lines.push(`- 补丁条目：${r.patchCount}，模组自带 zh_cn：${r.jarZhCount}`);
      lines.push(`- 缺译：${r.missing.length}（覆盖 ${pct}%）`);
      if (r.missing.length) {
        lines.push('- 缺失 key 列表：');
        for (const k of r.missing.slice(0, 50)) lines.push(`  - \`${k}\``);
        if (r.missing.length > 50) lines.push(`  - … 另有 ${r.missing.length - 50} 条`);
      }
      lines.push('');
      console.log(
        `[audit] ${namespace} v${r.version}: ${r.missing.length}/${r.total} 缺译`
      );
    } catch (e) {
      lines.push(`## ${label} (${namespace})`);
      lines.push(`- 出错：${e.message}`);
      lines.push('');
      console.error(`[audit] ${namespace} 出错: ${e.message}`);
    }
  }

  fs.writeFileSync(REPORT_PATH, lines.join('\n') + '\n', 'utf8');
  console.log(`\n报告已写入 ${REPORT_PATH}`);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
