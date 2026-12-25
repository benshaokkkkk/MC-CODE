import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packVersion = process.env.PACK_VERSION_ID || '1.4.6-yp';
const coreVersion = '1.9.1';
const addonVersion = '1.1.4';
const coreName = `Module-Shop-${coreVersion}-for-NeoForge-1.21.1.jar`;
const addonName = `module-shop-shipping-crate-${addonVersion}.jar`;
const corePath = path.join(root, 'source', 'bundled', coreName);
const addonPath = path.join(root, 'source', 'bundled', addonName);
const manifestPath = path.join(root, 'source', 'mods.manifest.json');
const packPath = path.join(root, 'source', 'pack.json');

for (const file of [corePath, addonPath]) {
  if (!fs.existsSync(file)) throw new Error(`Missing built bundle JAR: ${file}`);
}
const sha1Of = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
const sizeOf = (file) => fs.statSync(file).size;
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));

const coreEntry = {
  name: `模块商店 Module-Shop ${coreVersion}（整合包定制）`,
  file: `bundled/${coreName}`,
  originalName: coreName,
  sha1: sha1Of(corePath),
  size: sizeOf(corePath),
  source: 'bundled',
  version: coreVersion,
  manifestName: coreName,
};
const addonEntry = {
  name: `Module-Shop 实体出货箱附属 ${addonVersion}`,
  file: `bundled/${addonName}`,
  originalName: addonName,
  sha1: sha1Of(addonPath),
  size: sizeOf(addonPath),
  source: 'bundled',
  version: addonVersion,
  manifestName: addonName,
};

manifest.mods = manifest.mods.filter((mod) => {
  const name = mod.originalName ?? '';
  return !/^module-shop-shipping-crate-.*\.jar$/.test(name)
    && !/^Module-Shop-.*\.jar$/.test(name);
});
for (const mod of manifest.mods) {
  if (mod.source !== 'bundled' || !mod.file) continue;
  const bundledPath = path.join(root, 'source', mod.file);
  if (!fs.existsSync(bundledPath)) continue;
  mod.sha1 = sha1Of(bundledPath);
  mod.size = sizeOf(bundledPath);
}
const compatIndex = manifest.mods.findIndex((mod) => mod.originalName === 'cszw_compat-1.0.0.jar');
const insertion = compatIndex >= 0 ? compatIndex : manifest.mods.length;
manifest.mods.splice(insertion, 0, coreEntry, addonEntry);

pack.versionId = packVersion;
pack.modCount = manifest.mods.length;
pack.bundledMods = manifest.mods.filter((mod) => mod.source === 'bundled').length;
pack.artifact = `chongsheng-gaoji-zhiwang-${pack.versionId}.mrpack`;

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
fs.writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
console.log(`Prepared ${coreName}: ${sizeOf(corePath)} bytes, SHA1 ${sha1Of(corePath)}`);
console.log(`Prepared ${addonName}: ${sizeOf(addonPath)} bytes, SHA1 ${sha1Of(addonPath)}`);
console.log(`Updated ${pack.versionId} manifest: ${pack.modCount} mods (${pack.bundledMods} bundled)`);
