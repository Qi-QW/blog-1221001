import fs from 'node:fs/promises';
import path from 'node:path';

const DIST_IMAGES_DIR = path.resolve('dist/images');
const MAX_WIDTH = 1600;
const MIN_BYTES_TO_OPTIMIZE = 180 * 1024; // Only compress images > 180 KB

async function walk(dir) {
  let results = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(await walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  let sharp;
  try {
    ({ default: sharp } = await import('sharp'));
  } catch {
    console.log('[optimize-images] sharp not found, skipping post-build image optimization.');
    return;
  }

  const files = await walk(DIST_IMAGES_DIR);
  const targets = files.filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  if (targets.length === 0) {
    console.log('[optimize-images] No images in dist/images to optimize.');
    return;
  }

  let savedTotal = 0;
  let optimizedCount = 0;

  for (const file of targets) {
    const stat = await fs.stat(file);
    if (stat.size < MIN_BYTES_TO_OPTIMIZE) continue;

    const ext = path.extname(file).toLowerCase();
    const input = await fs.readFile(file);

    try {
      let pipeline = sharp(input)
        .rotate() // Preserve phone portrait/landscape EXIF orientation cleanly
        .resize({ width: MAX_WIDTH, withoutEnlargement: true });

      if (ext === '.jpg' || ext === '.jpeg') {
        pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true, progressive: true });
      } else if (ext === '.png') {
        pipeline = pipeline.png({ compressionLevel: 9, palette: true, quality: 85 });
      } else if (ext === '.webp') {
        pipeline = pipeline.webp({ quality: 82 });
      }

      const output = await pipeline.toBuffer();
      if (output.length < stat.size) {
        await fs.writeFile(file, output);
        const saved = stat.size - output.length;
        savedTotal += saved;
        optimizedCount += 1;
        console.log(
          `[optimize-images] ${path.relative('dist', file)}: ${(stat.size / 1024).toFixed(0)}KB -> ${(output.length / 1024).toFixed(0)}KB`
        );
      }
    } catch (err) {
      console.warn(`[optimize-images] Skipped ${file}: ${err.message}`);
    }
  }

  console.log(
    `[optimize-images] Done: ${optimizedCount}/${targets.length} image(s) optimized, saved ${(savedTotal / 1024).toFixed(1)}KB.`
  );
}

main();
