import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bundleName = 'module-shop-shipping-crate-1.1.1.jar';
const bundlePath = path.join(root, 'source', 'bundled', bundleName);
const manifestPath = path.join(root, 'source', 'mods.manifest.json');
const packPath = path.join(root, 'source', 'pack.json');

if (!fs.existsSync(bundlePath)) {
  throw new Error(`Missing built add-on JAR: ${bundlePath}`);
}
const bytes = fs.readFileSync(bundlePath);
const sha1 = crypto.createHash('sha1').update(bytes).digest('hex');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));

const entry = {
  name: 'Module-Shop 实体出货箱附属 1.1.1',
  file: `bundled/${bundleName}`,
  originalName: bundleName,
  sha1,
  size: bytes.length,
  source: 'bundled',
  version: '1.1.1',
  manifestName: bundleName,
};
manifest.mods = manifest.mods.filter((mod) => !/^module-shop-shipping-crate-.*\.jar$/.test(mod.originalName ?? ''));
for (const mod of manifest.mods) {
  if (mod.source !== 'bundled' || !mod.file) continue;
  const bundledPath = path.join(root, 'source', mod.file);
  if (!fs.existsSync(bundledPath)) continue;
  const bundledBytes = fs.readFileSync(bundledPath);
  mod.sha1 = crypto.createHash('sha1').update(bundledBytes).digest('hex');
  mod.size = bundledBytes.length;
}
const compatIndex = manifest.mods.findIndex((mod) => mod.originalName === 'cszw_compat-1.0.0.jar');
manifest.mods.splice(compatIndex >= 0 ? compatIndex : manifest.mods.length, 0, entry);

pack.versionId = '1.4.7-yp';
pack.modCount = manifest.mods.length;
pack.bundledMods = manifest.mods.filter((mod) => mod.source === 'bundled').length;
pack.artifact = `chongsheng-gaoji-zhiwang-${pack.versionId}.mrpack`;

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
fs.writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
console.log(`Prepared ${bundleName}: ${bytes.length} bytes, SHA1 ${sha1}`);
console.log(`Updated ${pack.versionId} manifest: ${pack.modCount} mods (${pack.bundledMods} bundled)`);
