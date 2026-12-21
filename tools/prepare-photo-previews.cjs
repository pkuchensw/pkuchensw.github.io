// Publish two sizes without camera metadata. Keep source files untouched.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

async function prepare() {
  const folder = path.join(__dirname, '..', 'assets', 'pic');
  const sizes = [['previews', 880, 82], ['large', 2560, 88]];
  for (const [name] of sizes) await fs.mkdir(path.join(folder, name), { recursive: true });
  let count = 0;
  for (const file of await fs.readdir(folder)) {
    if (!/\.(avif|gif|jpe?g|png|webp)$/i.test(file)) continue;
    const original = path.join(folder, file);
    const { mtimeMs } = await fs.stat(original);
    for (const [name, size, quality] of sizes) {
      const output = path.join(folder, name, file + '.webp');
      const existing = await fs.stat(output).catch(() => null);
      if (existing && existing.mtimeMs >= mtimeMs) continue;
      await sharp(original, { animated: /\.gif$/i.test(file) }).rotate()
        .resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality }).toFile(output);
      count++;
    }
  }
  console.log('Prepared ' + count + ' WebP files. Run tools/refresh-photo-snapshot.ps1 to update the gallery.');
}

prepare().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
