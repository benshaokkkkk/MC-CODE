import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = '1.0.1';
const jarName = `cszw_compat-${version}.jar`;
const jarPath = path.join(root, 'source', 'bundled', jarName);
const manifestPath = path.join(root, 'source', 'mods.manifest.json');
if (!fs.existsSync(jarPath)) throw new Error(`Missing built compatibility mod: ${jarPath}`);

const jar = fs.readFileSync(jarPath);
const sha1 = crypto.createHash('sha1').update(jar).digest('hex');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const entries = manifest.mods;
const oldIndex = entries.findIndex((mod) => /^cszw_compat-.*\.jar$/i.test(mod.originalName ?? ''));
const compatEntry = {
  name: '兼容补丁（整合包自带）',
  file: `bundled/${jarName}`,
  originalName: jarName,
  sha1,
  size: jar.length,
  source: 'bundled',
  version,
  manifestName: jarName,
};
if (oldIndex >= 0) entries.splice(oldIndex, 1, compatEntry);
else entries.push(compatEntry);

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Updated ${jarName}: ${jar.length} bytes, SHA1 ${sha1}`);
