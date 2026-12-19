#!/usr/bin/env node
// Writes a .br and a .gz beside every compressible file of the built web app, so the server sends them as they are
// (@fastify/static preCompressed) instead of compressing on every request. Images and video are already compressed.
// Usage: node scripts/precompress-web.mjs <dir>   (the Dockerfile runs it on build/web)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) { console.error("usage: precompress-web.mjs <built web dir>"); process.exit(2); }
const COMPRESSIBLE = /\.(js|mjs|css|html|json|svg|glb|gltf|bin|wasm|txt|webmanifest|xml|ttf|otf)$/i;
const MIN_BYTES = 1024;

let files = 0, before = 0, after = 0;
for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !COMPRESSIBLE.test(entry.name)) continue;
  const file = path.join(entry.parentPath ?? entry.path, entry.name);
  const raw = fs.readFileSync(file);
  if (raw.length < MIN_BYTES) continue;
  const br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
  const gz = zlib.gzipSync(raw, { level: 9 });
  // Only keep a copy that is actually smaller.
  if (br.length < raw.length) fs.writeFileSync(`${file}.br`, br);
  if (gz.length < raw.length) fs.writeFileSync(`${file}.gz`, gz);
  files++; before += raw.length; after += Math.min(br.length, raw.length);
}
console.log(`precompressed ${files} files: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB (brotli)`);
